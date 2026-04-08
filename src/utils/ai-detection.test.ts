import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { detectAITools } from './ai-detection.js';

describe('detectAITools', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devparadigm-test-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('should detect Cursor via .cursorrules', () => {
    fs.writeFileSync(path.join(tmpDir, '.cursorrules'), '');
    const result = detectAITools(tmpDir);
    expect(result.detected).toContain('Cursor');
  });

  it('should detect Claude Code via CLAUDE.md', () => {
    fs.writeFileSync(path.join(tmpDir, 'CLAUDE.md'), '# test');
    const result = detectAITools(tmpDir);
    expect(result.detected).toContain('Claude Code');
  });

  it('should detect multiple tools', () => {
    fs.writeFileSync(path.join(tmpDir, '.cursorrules'), '');
    fs.writeFileSync(path.join(tmpDir, 'CLAUDE.md'), '# test');
    const result = detectAITools(tmpDir);
    expect(result.detected).toContain('Cursor');
    expect(result.detected).toContain('Claude Code');
  });

  it('should return empty when no tools detected', () => {
    const result = detectAITools(tmpDir);
    expect(result.detected).toHaveLength(0);
  });

  it('should report signals for detected tools', () => {
    fs.writeFileSync(path.join(tmpDir, '.cursorrules'), '');
    const result = detectAITools(tmpDir);
    expect(result.signals['Cursor']).toContain('.cursorrules');
  });
});
