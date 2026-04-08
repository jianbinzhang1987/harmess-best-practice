import * as fs from 'node:fs';
import * as path from 'node:path';

interface AIToolDetectionResult {
  detected: string[];
  signals: Record<string, string[]>;
}

const TOOL_SIGNALS: Record<string, string[]> = {
  'Cursor': ['.cursorrules', '.cursor'],
  'Claude Code': ['CLAUDE.md'],
  'GitHub Copilot': ['.github/copilot'],
  'Windsurf': ['.windsurfrules'],
};

export function detectAITools(projectDir: string): AIToolDetectionResult {
  const detected: string[] = [];
  const signals: Record<string, string[]> = {};

  for (const [tool, files] of Object.entries(TOOL_SIGNALS)) {
    const found: string[] = [];
    for (const file of files) {
      if (fs.existsSync(path.join(projectDir, file))) {
        found.push(file);
      }
    }
    if (found.length > 0) {
      detected.push(tool);
      signals[tool] = found;
    }
  }

  return { detected, signals };
}
