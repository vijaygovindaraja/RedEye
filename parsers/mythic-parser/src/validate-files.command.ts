import type { Command } from 'commander';
import type { ParserValidateFiles } from '@redeye/parser-core';
import { ParserMessageTypes, writeParserMessage } from '@redeye/parser-core';
import { loadMythicFiles } from './parser/loadMythicFiles';
import { getMythicFileList } from './parser/loadMythicFiles';

type ValidateFilesCallbackOptions = {
	folder: string;
};

export const registerValidateFilesCommand = (program: Command) => {
	const validateFilesCommand = program.command('validate-files');
	validateFilesCommand.option(
		'-f, --folder </absolute/path/to/folder>',
		'A folder containing Mythic C2 JSON export files',
		(value) => value.replaceAll('"', '')
	);
	validateFilesCommand.action(async (options) => {
		writeParserMessage(ParserMessageTypes.Data, await validate(options));
	});
};

const validate = async (options: ValidateFilesCallbackOptions): Promise<ParserValidateFiles> => {
	const { valid, invalid } = getMythicFileList(options.folder);

	// Try to extract server names from the data
	const mythicData = loadMythicFiles(options.folder);
	const servers: Array<{ name: string }> = [];

	if (mythicData.c2profiles) {
		for (const profile of mythicData.c2profiles) {
			servers.push({ name: profile.name });
		}
	}

	// Fall back to deriving servers from callbacks
	if (servers.length === 0 && mythicData.callbacks) {
		const profileNames = new Set(
			mythicData.callbacks.map((cb) => cb.c2_profile || cb.payload_type).filter(Boolean)
		);
		for (const name of profileNames) {
			servers.push({ name });
		}
	}

	if (servers.length === 0) {
		servers.push({ name: 'mythic-server' });
	}

	return { servers, valid, invalid };
};
