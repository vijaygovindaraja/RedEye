/**
 * TypeScript interfaces for Mythic C2 JSON export data.
 *
 * Mythic is a collaborative, multi-platform red teaming framework.
 * These types represent the core data model exported from Mythic's
 * PostgreSQL database via its Scripting API or manual JSON export.
 *
 * @see https://github.com/its-a-feature/Mythic
 * @see https://docs.mythic-c2.net/
 */

export interface MythicCallback {
	id: number;
	agent_callback_id: string;
	display_id: number;
	init_callback: string; // ISO timestamp
	last_checkin: string; // ISO timestamp
	user: string;
	host: string;
	pid: number;
	ip: string;
	external_ip?: string;
	process_name?: string;
	description?: string;
	operator: string;
	active: boolean;
	integrity_level?: number;
	os?: string;
	architecture?: string;
	domain?: string;
	payload_type: string;
	c2_profile?: string;
}

export interface MythicTask {
	id: number;
	display_id: number;
	agent_task_id: string;
	callback_id: number;
	callback_display_id: number;
	operator: string;
	command_name: string;
	original_params: string;
	display_params?: string;
	comment?: string;
	timestamp: string; // ISO timestamp
	status: string;
	completed: boolean;
	stdout?: string;
	stderr?: string;
	opsec_pre_blocked?: boolean;
	opsec_pre_message?: string;
	opsec_post_blocked?: boolean;
	opsec_post_message?: string;
}

export interface MythicResponse {
	id: number;
	task_id: number;
	task_display_id: number;
	response: string;
	timestamp: string; // ISO timestamp
}

export interface MythicC2Profile {
	id: number;
	name: string;
	description?: string;
	is_p2p: boolean;
	running: boolean;
}

export interface MythicOperator {
	id: number;
	username: string;
	admin: boolean;
	active: boolean;
	last_login?: string; // ISO timestamp
	creation_time?: string; // ISO timestamp
}

export interface MythicPayload {
	id: number;
	uuid: string;
	description?: string;
	payload_type: string;
	creation_time: string;
	os?: string;
	c2_profiles?: string[];
	callback_alert?: boolean;
}

export interface MythicExport {
	callbacks?: MythicCallback[];
	tasks?: MythicTask[];
	responses?: MythicResponse[];
	c2profiles?: MythicC2Profile[];
	operators?: MythicOperator[];
	payloads?: MythicPayload[];
}
