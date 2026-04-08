import * as fs from 'node:fs';
import * as path from 'node:path';

type HookManager = 'husky' | 'lefthook' | 'none';

export function detectHookManager(projectDir: string): HookManager {
  if (fs.existsSync(path.join(projectDir, '.husky'))) return 'husky';
  if (fs.existsSync(path.join(projectDir, 'lefthook.yml'))) return 'lefthook';
  if (fs.existsSync(path.join(projectDir, '.git', 'hooks'))) return 'none';
  return 'none';
}

export function installGitHooks(projectDir: string): { installed: boolean; manager: HookManager; message: string } {
  const manager = detectHookManager(projectDir);

  if (manager === 'husky') {
    return installHuskyHook(projectDir);
  }

  if (manager === 'lefthook') {
    return installLefthookHook(projectDir);
  }

  return installPlainHook(projectDir);
}

function installHuskyHook(projectDir: string): { installed: boolean; manager: HookManager; message: string } {
  const hookDir = path.join(projectDir, '.husky');
  const hookFile = path.join(hookDir, 'pre-commit');

  const devparadigmCheck = `\n# DevParadigm: check for spec before commit\nnpx devparadigm pre-commit-check 2>/dev/null || true\n`;

  if (fs.existsSync(hookFile)) {
    const content = fs.readFileSync(hookFile, 'utf-8');
    if (content.includes('devparadigm')) {
      return { installed: true, manager: 'husky', message: 'Husky pre-commit hook already contains DevParadigm check' };
    }
    fs.appendFileSync(hookFile, devparadigmCheck);
    return { installed: true, manager: 'husky', message: 'Appended DevParadigm check to existing Husky pre-commit hook' };
  }

  fs.writeFileSync(hookFile, `#!/usr/bin/env sh\n. "$(dirname -- "$0")/_/husky.sh"\n${devparadigmCheck}`);
  return { installed: true, manager: 'husky', message: 'Created Husky pre-commit hook with DevParadigm check' };
}

function installLefthookHook(projectDir: string): { installed: boolean; manager: HookManager; message: string } {
  const configFile = path.join(projectDir, 'lefthook.yml');

  if (!fs.existsSync(configFile)) {
    return { installed: false, manager: 'lefthook', message: 'lefthook.yml not found' };
  }

  const content = fs.readFileSync(configFile, 'utf-8');
  if (content.includes('devparadigm')) {
    return { installed: true, manager: 'lefthook', message: 'Lefthook config already contains DevParadigm check' };
  }

  const addition = `
  # DevParadigm: check for spec before commit
  devparadigm-check:
    run: npx devparadigm pre-commit-check
`;

  fs.appendFileSync(configFile, addition);
  return { installed: true, manager: 'lefthook', message: 'Appended DevParadigm check to lefthook.yml' };
}

function installPlainHook(projectDir: string): { installed: boolean; manager: HookManager; message: string } {
  const hooksDir = path.join(projectDir, '.git', 'hooks');
  if (!fs.existsSync(hooksDir)) {
    return { installed: false, manager: 'none', message: 'No .git/hooks directory found' };
  }

  const hookFile = path.join(hooksDir, 'pre-commit');
  const devparadigmCheck = `# DevParadigm: check for spec before commit\nnpx devparadigm pre-commit-check 2>/dev/null || true\n`;

  if (fs.existsSync(hookFile)) {
    const content = fs.readFileSync(hookFile, 'utf-8');
    if (content.includes('devparadigm')) {
      return { installed: true, manager: 'none', message: 'Git pre-commit hook already contains DevParadigm check' };
    }
    fs.appendFileSync(hookFile, `\n${devparadigmCheck}`);
    return { installed: true, manager: 'none', message: 'Appended DevParadigm check to existing pre-commit hook' };
  }

  fs.writeFileSync(hookFile, `#!/bin/sh\n${devparadigmCheck}`);
  fs.chmodSync(hookFile, 0o755);
  return { installed: true, manager: 'none', message: 'Created pre-commit hook with DevParadigm check' };
}
