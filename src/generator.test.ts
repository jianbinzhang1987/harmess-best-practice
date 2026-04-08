import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { Generator } from './generator.js';
import type { InitAnswers } from './types.js';

describe('Generator', () => {
  let tmpDir: string;
  const sampleAnswers: InitAnswers = {
    teamSize: '5~15 人',
    tools: ['Cursor', 'Claude Code'],
    techStack: 'TypeScript + React',
    painPoints: ['代码质量参差不齐'],
    hasExistingStandards: false,
    existingStandardsPath: null,
  };

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devparadigm-test-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('should generate all 4 output files', () => {
    const projectDir = path.resolve(process.cwd());
    const generator = new Generator(projectDir);
    const result = generator.generate(sampleAnswers);

    expect(result.files).toHaveLength(4);
    expect(result.profile).toBe('team');
    expect(result.paradigms).toEqual(['OpenSpec', 'Superpowers', 'Compound Engineering']);
  });

  it('should generate files with correct paths', () => {
    const projectDir = path.resolve(process.cwd());
    const generator = new Generator(projectDir);
    const result = generator.generate(sampleAnswers);

    const paths = result.files.map(f => f.path);
    expect(paths).toContain('CLAUDE.md');
    expect(paths).toContain('.cursorrules');
    expect(paths).toContain(path.join('docs', 'workflow.md'));
    expect(paths).toContain(path.join('docs', 'checklist.md'));
  });

  it('should include tech stack in generated content', () => {
    const projectDir = path.resolve(process.cwd());
    const generator = new Generator(projectDir, { verbose: true });
    const result = generator.generate(sampleAnswers);

    const claudeMd = result.files.find(f => f.path === 'CLAUDE.md');
    expect(claudeMd?.content).toContain('TypeScript + React');
  });

  it('should include AI tools in generated content', () => {
    const projectDir = path.resolve(process.cwd());
    const generator = new Generator(projectDir, { verbose: true });
    const result = generator.generate(sampleAnswers);

    const claudeMd = result.files.find(f => f.path === 'CLAUDE.md');
    expect(claudeMd?.content).toContain('Cursor');
    expect(claudeMd?.content).toContain('Claude Code');
  });

  it('should support dry-run mode', () => {
    const projectDir = path.resolve(process.cwd());
    const generator = new Generator(tmpDir, { dryRun: true });
    const result = generator.generate(sampleAnswers);

    expect(fs.existsSync(path.join(tmpDir, 'CLAUDE.md'))).toBe(false);
    expect(result.files).toHaveLength(4);
  });

  it('should merge with existing CLAUDE.md', () => {
    const projectDir = path.resolve(process.cwd());
    const existingContent = '# Existing Project\n\nSome existing content.\n';
    fs.writeFileSync(path.join(tmpDir, 'CLAUDE.md'), existingContent);

    const generator = new Generator(tmpDir);
    generator.generate(sampleAnswers);

    const content = fs.readFileSync(path.join(tmpDir, 'CLAUDE.md'), 'utf-8');
    expect(content).toContain('Existing Project');
    expect(content).toContain('DevParadigm Generated');
    expect(content).toContain('TypeScript + React');
  });
});
