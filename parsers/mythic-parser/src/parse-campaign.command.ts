import type { Command } from 'commander';
import { ParserMessageTypes, writeParserMessage } from '@redeye/parser-core';
import { loadMythicFiles } from './parser/loadMythicFiles';
import { parseMythicExport } from './parser/parseMythicExport';

type CommandCallbackOptions = {
	folder?: string;
};

export const registerCampaignCommand = (program: Command) => {
	const campaignCommand = program.command('parse-campaign');
	campaignCommand.option(
		'-f, --folder </absolute/path/to/folder>',
		'The folder containing Mythic C2 JSON export files',
		(value) => value.replaceAll('"', '')
	);

	campaignCommand.action(campaignCommandAction);
};

const campaignCommandAction = async (options: CommandCallbackOptions) => {
	if (options.folder) {
		const mythicData = loadMythicFiles(options.folder);
		const parserOutput = parseMythicExport(mythicData);
		writeParserMessage(ParserMessageTypes.Data, parserOutput);
	} else {
		writeParserMessage(ParserMessageTypes.Error, 'No folder specified');
	}
};
