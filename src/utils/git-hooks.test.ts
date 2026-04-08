import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { detectHookManager, installGitHooks } from './git-hooks.js';

describe('git-hooks', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devparadigm-test-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  describe('detectHookManager', () => {
    it('should detect husky', () => {
      fs.mkdirSync(path.join(tmpDir, '.husky'));
      expect(detectHookManager(tmpDir)).toBe('husky');
    });

    it('should detect lefthook', () => {
      fs.writeFileSync(path.join(tmpDir, 'lefthook.yml'), 'pre-commit:');
      expect(detectHookManager(tmpDir)).toBe('lefthook');
    });

    it('should return none for plain git', () => {
      fs.mkdirSync(path.join(tmpDir, '.git', 'hooks'), { recursive: true });
      expect(detectHookManager(tmpDir)).toBe('none');
    });
  });

  describe('installGitHooks', () => {
    it('should append to existing husky pre-commit hook', () => {
      fs.mkdirSync(path.join(tmpDir, '.husky'));
      fs.writeFileSync(path.join(tmpDir, '.husky', 'pre-commit'), 'npm test\n');

      const result = installGitHooks(tmpDir);
      expect(result.installed).toBe(true);
      expect(result.manager).toBe('husky');

      const content = fs.readFileSync(path.join(tmpDir, '.husky', 'pre-commit'), 'utf-8');
      expect(content).toContain('npm test');
      expect(content).toContain('devparadigm');
    });

    it('should not duplicate devparadigm check', () => {
      fs.mkdirSync(path.join(tmpDir, '.husky'));
      fs.writeFileSync(path.join(tmpDir, '.husky', 'pre-commit'), 'npm test\ndevparadigm\n');

      const result = installGitHooks(tmpDir);
      expect(result.message).toContain('already contains');

      const content = fs.readFileSync(path.join(tmpDir, '.husky', 'pre-commit'), 'utf-8');
      const matches = content.match(/devparadigm/g);
      expect(matches!.length).toBe(1);
    });

    it('should create plain git hook when no manager', () => {
      fs.mkdirSync(path.join(tmpDir, '.git', 'hooks'), { recursive: true });

      const result = installGitHooks(tmpDir);
      expect(result.installed).toBe(true);

      const hookPath = path.join(tmpDir, '.git', 'hooks', 'pre-commit');
      expect(fs.existsSync(hookPath)).toBe(true);

      const content = fs.readFileSync(hookPath, 'utf-8');
      expect(content).toContain('devparadigm');
    });

    it('should append to lefthook.yml', () => {
      fs.writeFileSync(path.join(tmpDir, 'lefthook.yml'), 'pre-commit:\n  commands:\n    test:\n      run: npm test\n');

      const result = installGitHooks(tmpDir);
      expect(result.installed).toBe(true);

      const content = fs.readFileSync(path.join(tmpDir, 'lefthook.yml'), 'utf-8');
      expect(content).toContain('devparadigm');
    });
  });
});
