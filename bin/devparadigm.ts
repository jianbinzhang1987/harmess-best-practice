#!/usr/bin/env node

import { Command } from 'commander';
import { runInit } from '../src/commands/init.js';
import { runLearn } from '../src/commands/learn.js';

const program = new Command();

program
  .name('devparadigm')
  .description('AI 辅助研发范式配置引擎')
  .version('0.1.0');

program
  .command('init')
  .description('交互式生成团队 AI 开发范式配置')
  .option('--verbose', '显示详细输出')
  .option('--dry-run', '仅预览，不写入文件')
  .option('--force', '强制重新初始化')
  .action(async (options) => {
    const projectDir = process.cwd();
    try {
      await runInit(projectDir, {
        verbose: options.verbose,
        dryRun: options.dryRun,
        force: options.force,
      });
    } catch (error) {
      if (error instanceof Error && error.message === 'User cancelled') {
        process.exit(0);
      }
      console.error('Error:', error);
      process.exit(1);
    }
  });

program
  .command('learn')
  .description('记录 AI 编程踩坑经验')
  .action(async () => {
    const projectDir = process.cwd();
    try {
      await runLearn(projectDir);
    } catch (error) {
      if (error instanceof Error && error.message === 'User cancelled') {
        process.exit(0);
      }
      console.error('Error:', error);
      process.exit(1);
    }
  });

program.parse();
