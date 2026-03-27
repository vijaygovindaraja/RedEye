#! /usr/bin/env node

import { Command } from 'commander';
import { registerCampaignCommand } from './parse-campaign.command';
import { registerInfoCommand } from './info.command';
import { registerValidateFilesCommand } from './validate-files.command';

const program = new Command();
program
	.name('RedEye - Mythic C2 Parser')
	.description('CLI to parse Mythic C2 campaign exports')
	.version('0.0.1', '-v, --version', 'output the current version');
registerCampaignCommand(program);
registerInfoCommand(program);
registerValidateFilesCommand(program);
program.parse();
