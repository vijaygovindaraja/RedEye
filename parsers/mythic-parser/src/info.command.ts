import type { Command } from 'commander';
import type { ParserInfo } from '@redeye/parser-core';
import {
	ParserMessageTypes,
	ServerDelineationTypes,
	UploadType,
	ValidationMode,
	writeParserMessage,
} from '@redeye/parser-core';

export const registerInfoCommand = (program: Command) => {
	const infoCommand = program.command('info');

	infoCommand.action(() => {
		writeParserMessage(ParserMessageTypes.Data, aboutInfo);
	});
};

const aboutInfo: ParserInfo = {
	version: 1,
	id: 'mythic-parser',
	name: 'Mythic C2 Parser',
	uploadForm: {
		serverDelineation: ServerDelineationTypes.Database,
		enabledInBlueTeam: false,
		tabTitle: 'Mythic C2',
		fileUpload: {
			type: UploadType.Directory,
			validate: ValidationMode.Parser,
			description:
				'Upload a folder containing Mythic JSON export files (callbacks.json, tasks.json, responses.json, c2profiles.json, operators.json, payloads.json)',
		},
		fileDisplay: {
			editable: true,
		},
	},
};
