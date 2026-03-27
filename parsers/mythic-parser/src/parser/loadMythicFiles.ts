import fs from 'fs-extra';
import path from 'path';
import type { MythicExport } from '../mythic.types';
import { ParserMessageTypes, writeParserMessage } from '@redeye/parser-core';

/**
 * Expected folder structure for Mythic C2 export:
 *
 * mythic-export/
 * ├── callbacks.json      - Agent callbacks (beacons)
 * ├── tasks.json           - Tasked commands
 * ├── responses.json       - Task output/responses
 * ├── c2profiles.json      - C2 communication profiles (servers)
 * ├── operators.json       - Operator accounts
 * └── payloads.json        - Generated payloads (optional)
 *
 * Alternatively, all data can be in a single file:
 * └── mythic-export.json   - Combined export with all fields
 */

const KNOWN_FILES = ['callbacks.json', 'tasks.json', 'responses.json', 'c2profiles.json', 'operators.json', 'payloads.json'];

export function loadMythicFiles(folder: string): MythicExport {
	// Try loading a single combined export file first
	const combinedPath = findCombinedExport(folder);
	if (combinedPath) {
		writeParserMessage(ParserMessageTypes.Log, `Loading combined export: ${combinedPath}`);
		return JSON.parse(fs.readFileSync(combinedPath, 'utf8'));
	}

	// Load individual JSON files
	const data: MythicExport = {};

	data.callbacks = loadJsonFile(folder, 'callbacks.json');
	data.tasks = loadJsonFile(folder, 'tasks.json');
	data.responses = loadJsonFile(folder, 'responses.json');
	data.c2profiles = loadJsonFile(folder, 'c2profiles.json');
	data.operators = loadJsonFile(folder, 'operators.json');
	data.payloads = loadJsonFile(folder, 'payloads.json');

	if (!data.callbacks?.length && !data.tasks?.length) {
		writeParserMessage(
			ParserMessageTypes.Error,
			'No callbacks or tasks found. Ensure the folder contains Mythic export JSON files.'
		);
	}

	return data;
}

function findCombinedExport(folder: string): string | null {
	const files = fs.readdirSync(folder);
	for (const file of files) {
		if (file.endsWith('.json') && !KNOWN_FILES.includes(file)) {
			const filePath = path.join(folder, file);
			try {
				const content = JSON.parse(fs.readFileSync(filePath, 'utf8'));
				// Check if it looks like a combined export
				if (content.callbacks || content.tasks) {
					return filePath;
				}
			} catch {
				// Not a valid JSON file, skip
			}
		}
	}
	return null;
}

function loadJsonFile<T>(folder: string, filename: string): T[] {
	const filePath = path.join(folder, filename);
	if (!fs.existsSync(filePath)) {
		writeParserMessage(ParserMessageTypes.Log, `File not found (skipping): ${filename}`);
		return [];
	}
	try {
		writeParserMessage(ParserMessageTypes.Log, `Loading: ${filename}`);
		const content = JSON.parse(fs.readFileSync(filePath, 'utf8'));
		return Array.isArray(content) ? content : [];
	} catch (e) {
		writeParserMessage(ParserMessageTypes.Log, `Failed to parse ${filename}: ${e}`);
		return [];
	}
}

export function getMythicFileList(folder: string): { valid: string[]; invalid: string[] } {
	const files = fs.readdirSync(folder);
	const valid: string[] = [];
	const invalid: string[] = [];

	for (const file of files) {
		if (file.endsWith('.json')) {
			valid.push(file);
		} else {
			invalid.push(file);
		}
	}

	return { valid, invalid };
}
