import { describe, it, expect } from 'vitest';
import { scanForSensitiveInfo } from './sensitive-scan.js';

describe('scanForSensitiveInfo', () => {
  it('should detect API keys', () => {
    const result = scanForSensitiveInfo('my api_key = "sk-abcdef1234567890abcdef1234567890abcdef"');
    expect(result.hasSensitive).toBe(true);
    expect(result.findings.length).toBeGreaterThan(0);
  });

  it('should detect AWS keys', () => {
    const result = scanForSensitiveInfo('AWS key: AKIAIOSFODNN7EXAMPLE');
    expect(result.hasSensitive).toBe(true);
  });

  it('should detect GitHub tokens', () => {
    const result = scanForSensitiveInfo('token: ghp_1234567890abcdefghijklmnopqrstuvwxyz');
    expect(result.hasSensitive).toBe(true);
  });

  it('should detect passwords', () => {
    const result = scanForSensitiveInfo('password = "mySecretPassword123"');
    expect(result.hasSensitive).toBe(true);
  });

  it('should not flag normal text', () => {
    const result = scanForSensitiveInfo('AI 生成了一个多余的文件，需要删除');
    expect(result.hasSensitive).toBe(false);
    expect(result.findings).toHaveLength(0);
  });

  it('should not flag short non-sensitive strings', () => {
    const result = scanForSensitiveInfo('The quick brown fox jumps');
    expect(result.hasSensitive).toBe(false);
  });

  it('should handle multi-line input', () => {
    const text = `正常的第一行
第二行有 secret = "abcdefghijklmnopqrstuvwxyz123456"
第三行也正常`;
    const result = scanForSensitiveInfo(text);
    expect(result.hasSensitive).toBe(true);
    expect(result.findings[0].line).toBe(2);
  });
});
