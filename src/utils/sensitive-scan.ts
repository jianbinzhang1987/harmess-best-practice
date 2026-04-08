const SENSITIVE_PATTERNS: RegExp[] = [
  /(?:api[_-]?key|apikey)\s*[:=]\s*['"]?[a-zA-Z0-9]{20,}/i,
  /(?:password|passwd|pwd)\s*[:=]\s*['"]?[^\s'"]{8,}/i,
  /(?:secret|token)\s*[:=]\s*['"]?[a-zA-Z0-9]{20,}/i,
  /sk-[a-zA-Z0-9]{20,}/,
  /AKIA[0-9A-Z]{16}/,
  /ghp_[a-zA-Z0-9]{36}/,
  /gho_[a-zA-Z0-9]{36}/,
  /xox[bpors]-[a-zA-Z0-9-]+/,
];

export interface ScanResult {
  hasSensitive: boolean;
  findings: { line: number; match: string }[];
}

export function scanForSensitiveInfo(text: string): ScanResult {
  const findings: { line: number; match: string }[] = [];
  const lines = text.split('\n');

  for (let i = 0; i < lines.length; i++) {
    for (const pattern of SENSITIVE_PATTERNS) {
      const match = lines[i].match(pattern);
      if (match) {
        findings.push({
          line: i + 1,
          match: match[0].slice(0, 10) + '...',
        });
      }
    }
  }

  return {
    hasSensitive: findings.length > 0,
    findings,
  };
}
