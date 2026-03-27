import type {
	ParserBeacon,
	ParserCommand,
	ParserHost,
	ParserLink,
	ParserOperator,
	ParserServer,
} from '@redeye/parser-core';
import { LogType } from '@redeye/models';
import type {
	MythicCallback,
	MythicC2Profile,
	MythicExport,
	MythicOperator,
	MythicResponse,
	MythicTask,
} from '../mythic.types';

export function parseMythicExport(data: MythicExport) {
	const servers: Record<string, ParserServer> = {};
	const hosts: Record<string, ParserHost> = {};
	const beacons: Record<string, ParserBeacon> = {};
	const operators: Record<string, ParserOperator> = {};
	const commands: Record<string, ParserCommand> = {};
	const links: Record<string, ParserLink> = {};

	// Build a map of task_id -> aggregated responses for efficient lookup
	const responsesByTask = buildResponseMap(data.responses || []);

	// Parse C2 profiles as servers
	parseC2Profiles(data.c2profiles || [], data.callbacks || [], servers);

	// Parse operators
	parseOperators(data.operators || [], operators);

	// Parse callbacks as beacons and hosts
	parseCallbacks(data.callbacks || [], servers, hosts, beacons, links);

	// Parse tasks as commands
	parseTasks(data.tasks || [], responsesByTask, beacons, commands);

	return { servers, hosts, beacons, operators, commands, links };
}

function buildResponseMap(responses: MythicResponse[]): Map<number, string> {
	const responseMap = new Map<number, string>();
	// Sort by timestamp to concatenate responses in order
	const sorted = [...responses].sort(
		(a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
	);
	for (const resp of sorted) {
		const existing = responseMap.get(resp.task_id) || '';
		responseMap.set(resp.task_id, existing ? `${existing}\n${resp.response}` : resp.response);
	}
	return responseMap;
}

function parseC2Profiles(
	profiles: MythicC2Profile[],
	callbacks: MythicCallback[],
	servers: Record<string, ParserServer>
) {
	if (profiles.length > 0) {
		for (const profile of profiles) {
			servers[profile.name] = { name: profile.name };
		}
	}

	// If no profiles, derive servers from callback c2_profile fields
	if (Object.keys(servers).length === 0) {
		const profileNames = new Set(callbacks.map((cb) => cb.c2_profile || cb.payload_type).filter(Boolean));
		for (const name of profileNames) {
			servers[name] = { name };
		}
	}

	// Ensure at least one server exists
	if (Object.keys(servers).length === 0) {
		servers['mythic-server'] = { name: 'mythic-server' };
	}
}

function parseOperators(mythicOperators: MythicOperator[], operators: Record<string, ParserOperator>) {
	for (const op of mythicOperators) {
		operators[op.username] = {
			name: op.username,
			startTime: op.creation_time ? new Date(op.creation_time) : undefined,
			endTime: op.last_login ? new Date(op.last_login) : undefined,
		};
	}
}

function parseCallbacks(
	callbacks: MythicCallback[],
	servers: Record<string, ParserServer>,
	hosts: Record<string, ParserHost>,
	beacons: Record<string, ParserBeacon>,
	links: Record<string, ParserLink>
) {
	for (const cb of callbacks) {
		const serverName = cb.c2_profile || cb.payload_type || Object.keys(servers)[0];
		const beaconName = cb.agent_callback_id || `callback-${cb.display_id}`;
		const hostName = cb.host || `unknown-${cb.id}`;

		// Ensure server exists
		if (!servers[serverName]) {
			servers[serverName] = { name: serverName };
		}

		// Create host
		if (!hosts[hostName]) {
			hosts[hostName] = {
				name: hostName,
				server: serverName,
				os: cb.os,
				ip: cb.ip,
			};
		}

		// Create beacon (agent/callback)
		beacons[beaconName] = {
			name: beaconName,
			server: serverName,
			host: hostName,
			ip: cb.ip,
			process: cb.process_name,
			pid: cb.pid,
			startTime: cb.init_callback ? new Date(cb.init_callback) : undefined,
			endTime: cb.last_checkin ? new Date(cb.last_checkin) : undefined,
		};

		// Create link from server to beacon
		links[`${serverName}-${beaconName}`] = {
			from: serverName,
			to: beaconName,
		};
	}
}

function parseTasks(
	tasks: MythicTask[],
	responsesByTask: Map<number, string>,
	beacons: Record<string, ParserBeacon>,
	commands: Record<string, ParserCommand>
) {
	// Build a map of callback_id to beacon name for lookup
	const callbackToBeacon = new Map<number, string>();
	// We need to look up by callback_display_id since tasks reference it
	for (const [beaconName, beacon] of Object.entries(beacons)) {
		// The beacon name is the agent_callback_id, but tasks reference callback_display_id
		// Store both the display_id mapping and the name
		callbackToBeacon.set(0, beaconName); // fallback
	}

	// Sort tasks by timestamp
	const sortedTasks = [...tasks].sort(
		(a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
	);

	// Build callback_id -> beacon name map from task callback references
	const callbackIdToBeacon = new Map<number, string>();
	for (const task of sortedTasks) {
		const callbackKey = `callback-${task.callback_display_id}`;
		// Find matching beacon by iterating beacons
		for (const [beaconName, beacon] of Object.entries(beacons)) {
			if (beaconName === callbackKey || beaconName.includes(String(task.callback_display_id))) {
				callbackIdToBeacon.set(task.callback_id, beaconName);
				break;
			}
		}
		// If no match found, use the callback key directly
		if (!callbackIdToBeacon.has(task.callback_id)) {
			callbackIdToBeacon.set(task.callback_id, callbackKey);
		}
	}

	for (const task of sortedTasks) {
		const beaconName = callbackIdToBeacon.get(task.callback_id) || `callback-${task.callback_display_id}`;
		const commandInput = task.display_params
			? `${task.command_name} ${task.display_params}`
			: `${task.command_name} ${task.original_params}`;

		const responseOutput = responsesByTask.get(task.id) || task.stdout || '';
		const taskDateTime = new Date(task.timestamp);

		commands[`task-${task.display_id}`] = {
			beacon: beaconName,
			operator: task.operator || undefined,
			commandFailed: task.status === 'error',
			input: {
				blob: commandInput.trim(),
				dateTime: taskDateTime,
				logType: LogType.BEACON,
			},
			output: responseOutput
				? {
						blob: responseOutput,
						dateTime: taskDateTime,
						logType: LogType.BEACON,
				  }
				: undefined,
		};
	}
}
