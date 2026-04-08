import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import {
  createMarker,
  removeMarker,
  hasCrashedInit,
  isAlreadyInitialized,
  readState,
  writeState,
  addDevparadigmToGitignore,
} from './idempotency.js';

describe('idempotency', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devparadigm-test-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  describe('marker file', () => {
    it('should create and detect marker', () => {
      createMarker(tmpDir);
      expect(hasCrashedInit(tmpDir)).toBe(true);
    });

    it('should remove marker', () => {
      createMarker(tmpDir);
      removeMarker(tmpDir);
      expect(hasCrashedInit(tmpDir)).toBe(false);
    });

    it('should not crash when removing non-existent marker', () => {
      expect(() => removeMarker(tmpDir)).not.toThrow();
    });
  });

  describe('state', () => {
    it('should return null when no state exists', () => {
      expect(readState(tmpDir)).toBeNull();
    });

    it('should write and read state', () => {
      writeState(tmpDir, { profile: 'team', paradigms: ['openspec'] });
      const state = readState(tmpDir);
      expect(state).toEqual({ profile: 'team', paradigms: ['openspec'] });
    });

    it('should detect initialized project', () => {
      expect(isAlreadyInitialized(tmpDir)).toBe(false);
      writeState(tmpDir, { profile: 'team' });
      expect(isAlreadyInitialized(tmpDir)).toBe(true);
    });
  });

  describe('gitignore', () => {
    it('should create .gitignore if not exists', () => {
      addDevparadigmToGitignore(tmpDir);
      const content = fs.readFileSync(path.join(tmpDir, '.gitignore'), 'utf-8');
      expect(content).toContain('.devparadigm/');
    });

    it('should append to existing .gitignore', () => {
      fs.writeFileSync(path.join(tmpDir, '.gitignore'), 'node_modules/\n');
      addDevparadigmToGitignore(tmpDir);
      const content = fs.readFileSync(path.join(tmpDir, '.gitignore'), 'utf-8');
      expect(content).toContain('node_modules/');
      expect(content).toContain('.devparadigm/');
    });

    it('should not duplicate entries', () => {
      addDevparadigmToGitignore(tmpDir);
      addDevparadigmToGitignore(tmpDir);
      const content = fs.readFileSync(path.join(tmpDir, '.gitignore'), 'utf-8');
      const matches = content.match(/\.devparadigm\//g);
      expect(matches).toHaveLength(1);
    });
  });
});
