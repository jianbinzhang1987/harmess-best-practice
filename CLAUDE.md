# gstack

For all web browsing, use the `/browse` skill from gstack. **Never** use `mcp__claude-in-chrome__*` tools.

## Available gstack skills

`/office-hours`, `/plan-ceo-review`, `/plan-eng-review`, `/plan-design-review`, `/design-consultation`, `/design-shotgun`, `/design-html`, `/review`, `/ship`, `/land-and-deploy`, `/canary`, `/benchmark`, `/browse`, `/connect-chrome`, `/qa`, `/qa-only`, `/design-review`, `/setup-browser-cookies`, `/setup-deploy`, `/retro`, `/investigate`, `/document-release`, `/codex`, `/cso`, `/autoplan`, `/plan-devex-review`, `/devex-review`, `/careful`, `/freeze`, `/guard`, `/unfreeze`, `/gstack-upgrade`, `/learn`

## gstack (recommended)

This project uses [gstack](https://github.com/garrytan/gstack) for AI-assisted workflows.
Install it for the best experience:

```bash
git clone --depth 1 https://github.com/garrytan/gstack.git ~/.claude/skills/gstack
cd ~/.claude/skills/gstack && ./setup --team
```

Skills like /qa, /ship, /review, /investigate, and /browse become available after install.
Use /browse for all web browsing. Use ~/.claude/skills/gstack/... for gstack file paths.


<!-- DevParadigm Generated -->
# 项目开发规范

> 由 DevParadigm 生成 | Profile: 5~15 人 | 范式: OpenSpec + Superpowers + Compound Engineering

## AI 使用纪律

### 代码生成规范
- 第一步永远是生成空函数/类型接口骨架，提交审核后再填业务逻辑
- 禁止一次性生成超过 3 个文件
- 所有 AI 生成的代码必须经过人工审查后才能合并

### 规格驱动开发（OpenSpec 适配）
- 所有需求必须先写成 /docs/specs/ 下的 .md 文件
- Spec 包含：目标、约束、排除项、验收标准
- 不写 Spec，AI 禁止动工
- Spec 必须经过至少一人审核后才能进入开发
- 遵循 Propose → Define → Apply → Archive 的严格生命周期

### 测试驱动（Superpowers 适配）
- AI 必须在独立的 Git 分支中工作
- 核心业务代码必须先写测试用例（TDD）
- 测试覆盖率目标：核心模块 >= 80%

### 经验沉淀（Compound Engineering 适配）
- 遇到 AI 犯错，修复后使用 `devparadigm learn` 记录
- 格式：日期 | 问题 | 原因 | 解决方案 | 规则
- 每周 Review learnings，提炼新的规则加入本文档

## 角色指令
- 产品需求阶段：使用 /docs/specs/ 模板
- 开发阶段：遵循 TDD 流程，在独立分支上工作
- Review 阶段：使用 ./docs/checklist.md
- 踩坑记录：使用 `devparadigm learn`

## 项目信息
- **团队规模**: 5~15 人
- **技术栈**: TypeScript + React
- **AI 工具**: Cursor, Claude Code
- **主要痛点**: 代码质量参差不齐
