import * as fs from 'node:fs';
import * as path from 'node:path';
import Handlebars from 'handlebars';
import yaml from 'js-yaml';
import type { Paradigm, InitAnswers, GenerationResult, GeneratedFile } from './types.js';
import { getTeamProfile } from './profiles/team.js';

interface FileConflictStrategy {
  exists: boolean;
  action: 'overwrite' | 'merge' | 'skip';
}

export class Generator {
  private projectDir: string;
  private verbose: boolean;
  private dryRun: boolean;

  constructor(projectDir: string, options: { verbose?: boolean; dryRun?: boolean } = {}) {
    this.projectDir = projectDir;
    this.verbose = options.verbose ?? false;
    this.dryRun = options.dryRun ?? false;
  }

  generate(answers: InitAnswers): GenerationResult {
    const profile = getTeamProfile();
    const paradigms = this.loadParadigms(profile.paradigms);
    const templateData = this.buildTemplateData(answers, paradigms);
    const files = this.renderAndWrite(templateData);

    return {
      files,
      paradigms: paradigms.map(p => p.name),
      profile: profile.name,
    };
  }

  private loadParadigms(names: string[]): Paradigm[] {
    const paradigmsDir = this.getParadigmsDir();
    return names.map(name => {
      const filePath = path.join(paradigmsDir, `${name}.yaml`);
      const content = fs.readFileSync(filePath, 'utf-8');
      return yaml.load(content) as Paradigm;
    });
  }

  private getParadigmsDir(): string {
    // 1. Dev mode: paradigms/ in project dir
    const devPath = path.resolve(this.projectDir, 'paradigms');
    if (fs.existsSync(devPath)) return devPath;

    // 2. Relative to this source file (production)
    const thisFileDir = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'));
    const prodPath = path.resolve(thisFileDir, '..', '..', 'paradigms');
    if (fs.existsSync(prodPath)) return prodPath;

    // 3. CWD fallback (for tests and unusual setups)
    const cwdPath = path.resolve(process.cwd(), 'paradigms');
    if (fs.existsSync(cwdPath)) return cwdPath;

    throw new Error('Paradigms directory not found');
  }

  private buildTemplateData(answers: InitAnswers, paradigms: Paradigm[]) {
    return {
      teamSize: answers.teamSize,
      tools: answers.tools.join(', '),
      techStack: answers.techStack,
      painPoints: answers.painPoints.join(', '),
      hasExistingStandards: answers.hasExistingStandards,
      existingStandardsPath: answers.existingStandardsPath,
      paradigms: paradigms.map(p => ({
        name: p.name,
        description: p.description,
        rules: p.rules,
      })),
    };
  }

  private renderAndWrite(data: Record<string, unknown>): GeneratedFile[] {
    const results: GeneratedFile[] = [];
    const templatesDir = this.getTemplatesDir();

    const templateFiles: Record<string, string> = {
      'CLAUDE.md.hbs': 'CLAUDE.md',
      'cursorrules.hbs': '.cursorrules',
      'workflow.md.hbs': path.join('docs', 'workflow.md'),
      'checklist.md.hbs': path.join('docs', 'checklist.md'),
    };

    for (const [templateName, outputPath] of Object.entries(templateFiles)) {
      const templatePath = path.join(templatesDir, templateName);
      const templateContent = fs.readFileSync(templatePath, 'utf-8');
      const compiled = Handlebars.compile(templateContent);
      const rendered = compiled(data);

      const fullPath = path.join(this.projectDir, outputPath);
      const conflict = this.checkConflict(fullPath);

      let action: 'created' | 'merged' | 'skipped' | 'overwrite' = 'created';

      if (conflict.exists && conflict.action === 'skip') {
        action = 'skipped';
      } else if (conflict.exists && conflict.action === 'merge') {
        const merged = this.mergeContent(fullPath, rendered);
        if (!this.dryRun) {
          fs.mkdirSync(path.dirname(fullPath), { recursive: true });
          fs.writeFileSync(fullPath, merged);
        }
        action = 'merged';
      } else {
        if (!this.dryRun) {
          fs.mkdirSync(path.dirname(fullPath), { recursive: true });
          fs.writeFileSync(fullPath, rendered);
        }
        action = conflict.exists ? 'overwrite' : 'created';
      }

      results.push({
        path: outputPath,
        content: this.verbose ? rendered : `[${action}] ${outputPath}`,
        action,
      });
    }

    return results;
  }

  private getTemplatesDir(): string {
    // 1. Dev mode: templates in project source
    const devPath = path.resolve(this.projectDir, 'src', 'templates', 'team');
    if (fs.existsSync(devPath)) return devPath;

    // 2. Relative to this source file (production)
    const thisFileDir = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'));
    const prodPath = path.resolve(thisFileDir, 'templates', 'team');
    if (fs.existsSync(prodPath)) return prodPath;

    // 3. CWD fallback
    const cwdPath = path.resolve(process.cwd(), 'src', 'templates', 'team');
    if (fs.existsSync(cwdPath)) return cwdPath;

    throw new Error('Templates directory not found');
  }

  private checkConflict(filePath: string): FileConflictStrategy {
    if (!fs.existsSync(filePath)) {
      return { exists: false, action: 'overwrite' };
    }
    return { exists: true, action: 'merge' };
  }

  private mergeContent(filePath: string, newContent: string): string {
    const existing = fs.readFileSync(filePath, 'utf-8');
    const marker = '\n\n<!-- DevParadigm Generated -->\n';
    const cleaned = existing.split(marker)[0];
    return cleaned + marker + newContent;
  }
}
