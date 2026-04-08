export interface ParadigmRule {
  id: string;
  description: string;
  severity: 'mandatory' | 'recommended' | 'optional';
  template_sections: string[];
}

export interface ParadigmOutput {
  target: string;
  section: string;
}

export interface Paradigm {
  name: string;
  version: string;
  description: string;
  rules: ParadigmRule[];
  outputs: ParadigmOutput[];
}

export interface InitAnswers {
  teamSize: string;
  tools: string[];
  techStack: string;
  painPoints: string[];
  hasExistingStandards: boolean;
  existingStandardsPath: string | null;
}

export interface GenerationResult {
  files: GeneratedFile[];
  paradigms: string[];
  profile: string;
}

export interface GeneratedFile {
  path: string;
  content: string;
  action: 'created' | 'merged' | 'skipped' | 'overwrite';
}

export interface LearningEntry {
  date: string;
  problem: string;
  cause: string;
  solution: string;
  rule: string;
}
