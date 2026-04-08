import * as fs from 'node:fs';
import * as path from 'node:path';

const MARKER_FILE = '.devparadigm-in-progress';
const STATE_DIR = '.devparadigm';
const STATE_FILE = 'state.json';

export function createMarker(projectDir: string): void {
  const markerPath = path.join(projectDir, MARKER_FILE);
  fs.writeFileSync(markerPath, JSON.stringify({
    startedAt: new Date().toISOString(),
    pid: process.pid,
  }));
}

export function removeMarker(projectDir: string): void {
  const markerPath = path.join(projectDir, MARKER_FILE);
  if (fs.existsSync(markerPath)) {
    fs.unlinkSync(markerPath);
  }
}

export function hasCrashedInit(projectDir: string): boolean {
  return fs.existsSync(path.join(projectDir, MARKER_FILE));
}

export function getStateDir(projectDir: string): string {
  return path.join(projectDir, STATE_DIR);
}

export function readState(projectDir: string): Record<string, unknown> | null {
  const statePath = path.join(getStateDir(projectDir), STATE_FILE);
  if (!fs.existsSync(statePath)) return null;
  return JSON.parse(fs.readFileSync(statePath, 'utf-8'));
}

export function writeState(projectDir: string, state: Record<string, unknown>): void {
  const stateDir = getStateDir(projectDir);
  fs.mkdirSync(stateDir, { recursive: true });
  fs.writeFileSync(
    path.join(stateDir, STATE_FILE),
    JSON.stringify(state, null, 2)
  );
}

export function isAlreadyInitialized(projectDir: string): boolean {
  return fs.existsSync(path.join(getStateDir(projectDir), STATE_FILE));
}

export function addDevparadigmToGitignore(projectDir: string): void {
  const gitignorePath = path.join(projectDir, '.gitignore');
  const entry = '\n# DevParadigm runtime state\n.devparadigm/\n.devparadigm-in-progress\n';

  if (fs.existsSync(gitignorePath)) {
    const content = fs.readFileSync(gitignorePath, 'utf-8');
    if (!content.includes('.devparadigm/')) {
      fs.appendFileSync(gitignorePath, entry);
    }
  } else {
    fs.writeFileSync(gitignorePath, entry.trim() + '\n');
  }
}
