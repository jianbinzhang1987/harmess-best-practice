import * as p from '@clack/prompts';
import pc from 'picocolors';
import * as path from 'node:path';
import * as fs from 'node:fs';
import { scanForSensitiveInfo } from '../utils/sensitive-scan.js';
import { getStateDir } from '../utils/idempotency.js';
import type { LearningEntry } from '../types.js';

const LEARNINGS_FILE = 'learnings.jsonl';

export async function runLearn(projectDir: string): Promise<void> {
  p.intro(pc.bgCyan(pc.black(' DevParadigm Learn ')));

  const problem = await p.text({
    message: '遇到什么问题？',
    placeholder: '描述 AI 工具犯的错误或踩坑',
    validate: (v) => { if (!v?.trim()) return '请描述问题'; },
  });
  if (p.isCancel(problem)) { p.outro(pc.yellow('已取消')); return; }

  const cause = await p.text({
    message: '根本原因是什么？',
    placeholder: '为什么会发生这个问题',
    validate: (v) => { if (!v?.trim()) return '请描述原因'; },
  });
  if (p.isCancel(cause)) { p.outro(pc.yellow('已取消')); return; }

  const solution = await p.text({
    message: '怎么解决的？',
    placeholder: '具体的解决方案',
    validate: (v) => { if (!v?.trim()) return '请描述解决方案'; },
  });
  if (p.isCancel(solution)) { p.outro(pc.yellow('已取消')); return; }

  const rule = await p.text({
    message: '提炼的规则是什么？',
    placeholder: '一句话总结，避免以后再犯',
    validate: (v) => { if (!v?.trim()) return '请输入规则'; },
  });
  if (p.isCancel(rule)) { p.outro(pc.yellow('已取消')); return; }

  const entry: LearningEntry = {
    date: new Date().toISOString().split('T')[0],
    problem: problem as string,
    cause: cause as string,
    solution: solution as string,
    rule: rule as string,
  };

  // Scan for sensitive info
  const combinedText = `${entry.problem} ${entry.cause} ${entry.solution} ${entry.rule}`;
  const scanResult = scanForSensitiveInfo(combinedText);

  if (scanResult.hasSensitive) {
    p.log.warn(pc.yellow('检测到可能的敏感信息！'));
    for (const finding of scanResult.findings) {
      console.log(pc.red(`  行 ${finding.line}: ${finding.match}`));
    }

    const proceed = await p.confirm({
      message: '是否移除敏感信息后继续？',
      initialValue: false,
    });
    if (p.isCancel(proceed) || !proceed) {
      p.outro(pc.yellow('已取消，请修改后重试'));
      return;
    }
  }

  // Write learning entry
  const stateDir = getStateDir(projectDir);
  const learningsPath = path.join(stateDir, LEARNINGS_FILE);

  fs.mkdirSync(stateDir, { recursive: true });
  fs.appendFileSync(learningsPath, JSON.stringify(entry) + '\n');

  const count = fs.readFileSync(learningsPath, 'utf-8').trim().split('\n').length;

  p.note(`规则: ${entry.rule}\n累计经验: ${count} 条`, '经验已记录');

  if (count % 5 === 0) {
    p.note('已积累 ' + count + ' 条经验，建议本周 Review 后提炼新规则加入项目规范', 'Review 提醒');
  }

  p.outro(pc.green('经验已记录到 .devparadigm/learnings.jsonl'));
}
