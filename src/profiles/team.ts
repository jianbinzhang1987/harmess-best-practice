import type { Paradigm } from '../types.js';

export interface TeamProfileConfig {
  name: string;
  description: string;
  sizeRange: string;
  paradigms: string[];
}

export const TEAM_PROFILE: TeamProfileConfig = {
  name: 'team',
  description: '5~15 人开发团队 — 正规军阵地战',
  sizeRange: '5~15',
  paradigms: ['openspec', 'superpowers', 'compound'],
};

export function getTeamProfile(): TeamProfileConfig {
  return TEAM_PROFILE;
}

export function getParadigmNames(): string[] {
  return TEAM_PROFILE.paradigms;
}
