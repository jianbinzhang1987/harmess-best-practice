import * as p from '@clack/prompts';
import pc from 'picocolors';
import * as path from 'node:path';
import * as fs from 'node:fs';
import { Generator } from '../generator.js';
import { detectAITools } from '../utils/ai-detection.js';
import { installGitHooks } from '../utils/git-hooks.js';
import {
  createMarker,
  removeMarker,
  hasCrashedInit,
  isAlreadyInitialized,
  writeState,
  addDevparadigmToGitignore,
} from '../utils/idempotency.js';
import type { InitAnswers, GenerationResult } from '../types.js';

export interface InitOptions {
  verbose?: boolean;
  dryRun?: boolean;
  force?: boolean;
}

export async function runInit(projectDir: string, options: InitOptions = {}): Promise<void> {
  p.intro(pc.bgCyan(pc.black(' DevParadigm Init ')));

  // Check for crashed previous init
  if (hasCrashedInit(projectDir)) {
    const recover = await p.confirm({
      message: '检测到上次未完成的初始化，是否恢复？',
      initialValue: true,
    });
    if (p.isCancel(recover) || !recover) {
      removeMarker(projectDir);
    }
  }

  // Idempotency check
  if (isAlreadyInitialized(projectDir) && !options.force) {
    const reinit = await p.confirm({
      message: '项目已初始化过，是否重新生成？',
      initialValue: false,
    });
    if (p.isCancel(reinit) || !reinit) {
      p.outro(pc.yellow('已取消'));
      return;
    }
  }

  createMarker(projectDir);

  try {
    // Auto-detect AI tools
    const detection = detectAITools(projectDir);

    const s = p.spinner();
    s.start('收集团队信息...');

    // Interactive prompts
    const answers = await collectAnswers(projectDir, detection.detected);

    s.stop('信息收集完成');

    // Generate files
    s.start('生成配置文件...');

    const generator = new Generator(projectDir, {
      verbose: options.verbose,
      dryRun: options.dryRun,
    });

    const result = generator.generate(answers);

    s.stop('配置文件生成完成');

    // Display results
    displayResults(result);

    // Install Git hooks
    const hookResult = installGitHooks(projectDir);
    p.note(hookResult.message, 'Git Hooks');

    // Update .gitignore
    if (!options.dryRun) {
      addDevparadigmToGitignore(projectDir);
    }

    // Save state
    if (!options.dryRun) {
      writeState(projectDir, {
        profile: result.profile,
        paradigms: result.paradigms,
        initializedAt: new Date().toISOString(),
        answers: {
          teamSize: answers.teamSize,
          tools: answers.tools,
          techStack: answers.techStack,
        },
      });
    }

    removeMarker(projectDir);

    p.outro(pc.green('初始化完成！') + '\n\n下一步：\n1. 检查生成的配置文件\n2. 提交到 Git 仓库\n3. 团队成员拉取后即可使用');
  } catch (error) {
    removeMarker(projectDir);
    throw error;
  }
}

async function collectAnswers(projectDir: string, detectedTools: string[]): Promise<InitAnswers> {
  const teamSize = await p.select({
    message: '你的团队有多少开发人员？',
    options: [
      { value: '1~3 人', label: '1~3 人 (超级个体)' },
      { value: '4~5 人', label: '4~5 人 (小队)' },
      { value: '5~15 人', label: '5~15 人 (团队) ← MVP' },
      { value: '16+ 人', label: '16+ 人 (企业级)' },
    ],
    initialValue: '5~15 人',
  });

  if (p.isCancel(teamSize)) {
    throw new Error('User cancelled');
  }

  const defaultTools = detectedTools.length > 0 ? detectedTools : ['Cursor', 'Claude Code'];
  const tools = await p.multiselect({
    message: '主要使用哪些 AI 编程工具？' + (detectedTools.length > 0 ? pc.dim(' (已自动检测到: ' + detectedTools.join(', ') + ')') : ''),
    options: [
      { value: 'Cursor', label: 'Cursor' },
      { value: 'Claude Code', label: 'Claude Code' },
      { value: 'GitHub Copilot', label: 'GitHub Copilot' },
      { value: 'Windsurf', label: 'Windsurf' },
    ],
    initialValues: defaultTools,
    required: true,
  });

  if (p.isCancel(tools)) {
    throw new Error('User cancelled');
  }

  const techStack = await p.text({
    message: '技术栈是什么？',
    placeholder: '例如: TypeScript + React',
    validate: (value) => {
      if (!value || value.trim().length === 0) return '请输入技术栈';
    },
  });

  if (p.isCancel(techStack)) {
    throw new Error('User cancelled');
  }

  const painPoints = await p.multiselect({
    message: '当前最大的痛点是什么？',
    options: [
      { value: '需求到开发的衔接混乱', label: '需求到开发的衔接混乱' },
      { value: '代码质量参差不齐', label: '代码质量参差不齐' },
      { value: '测试覆盖不足', label: '测试覆盖不足' },
      { value: '跨角色协作效率低', label: '跨角色协作效率低' },
    ],
    required: false,
  });

  if (p.isCancel(painPoints)) {
    throw new Error('User cancelled');
  }

  const hasStandards = await p.confirm({
    message: '是否已有团队编码规范文档？',
    initialValue: false,
  });

  if (p.isCancel(hasStandards)) {
    throw new Error('User cancelled');
  }

  let existingStandardsPath: string | null = null;
  if (hasStandards) {
    const standardsPath = await p.text({
      message: '现有规范文件路径？',
      placeholder: '例如: ./docs/coding-standards.md',
    });
    if (!p.isCancel(standardsPath)) {
      existingStandardsPath = standardsPath;
    }
  }

  return {
    teamSize: teamSize as string,
    tools: tools as string[],
    techStack: techStack as string,
    painPoints: painPoints as string[],
    hasExistingStandards: !!hasStandards,
    existingStandardsPath,
  };
}

function displayResults(result: GenerationResult): void {
  const lines: string[] = [
    `Profile: ${result.profile}`,
    `范式组合: ${result.paradigms.join(' + ')}`,
    '',
    '生成文件:',
  ];

  for (const file of result.files) {
    const icon = file.action === 'created' ? '+' : file.action === 'merged' ? '~' : '-';
    lines.push(`  ${icon} ${file.path} (${file.action})`);
  }

  p.note(lines.join('\n'), '生成结果');
}
