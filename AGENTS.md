# AGENTS.md

本文件只放每次会话必读的工程规则与索引；用法、设计与细节各归其层，不在这里复述。

## 技能索引

非平凡任务按 mattpocock/skills 链走（技能装在用户级技能目录，按名字调用，仓库不内置）：

- 澄清设计：grill-with-docs（边问边记术语与 ADR）
- 落规格：to-spec（综合共识发 spec 到 issue tracker，标 `ready-for-agent`）
- 拆票：to-tickets（仅多票任务需要）
- 实现：implement（单分支 tdd）；多票并发才用 implement-spec
- 评审：code-review

## 底线约束

- 新能力先经 to-spec 落 spec 再实现，非平凡任务先走 grill-with-docs 澄清；修 bug 直接修，并补一个能复现的测试。
- 行为变更先写测试；纯函数层必须有单测。
- 能用 lint 或类型表达的规则不写进文档；写进文档的规则必须能判定。
- 提交信息遵循 Conventional Commits，提交前钩子对暂存文件跑 lint 与格式检查。
- 完成前跑 `npm run check`；只报告实际运行的命令和结果。
- 生成物不手改，改脚本或登记表。
- 文档分层：本文件只放每次必读规则，受 `check:docs` 体量上限约束。
- 不代用户提交或推送，除非任务明确要求。

## 目录

```
src/             产品代码与单测（*.test.ts 就近放置）
scripts/         构建脚本与检查脚本（Node 原生 TypeScript）
docs/            工程规范、领域文档与历史档案（spec/issue 在 GitHub Issues）
.github/         CI 与 PR 模板
AGENTS.md        每次会话必读的规则与索引
```

## 命令

```bash
npm install
npm run lint
npm run format
npm run format:check
npm test
npm run check
node --experimental-strip-types scripts/checks/check-doc-budget.ts
```

## 改动流程

- **新增能力/行为变更：** grill-with-docs 澄清 → to-spec 发 spec 到 GitHub Issues（标 `ready-for-agent`）→ implement 按 tdd 实现 → code-review；多票任务先经 to-tickets 拆分。
- **修 bug：** 能直接定位就直接修，补一个能复现的测试；不新建 spec。
- **PR 正文：** 按 `.github/pull_request_template.md` 的四段填写；CI 校验四个标题齐全且「验证」非空。
- **合并：** 只经 PR 合并到 `main`，不直接推送默认分支。
- **完成前：** 至少运行 `npm run check`；涉及构建时再跑构建命令。

## 文档治理

- 事实一处：根 AGENTS.md 只放每次必读规则；技能配置见 `docs/agents/`，spec 与取舍记录在 issue tracker。
- 领域术语记 `GLOSSARY.md`、难回退的决策记 `docs/adr/`，按需懒创建；消费规则见 `docs/agents/domain.md`。
- 设计必须带取舍，不写实现流水账。
- 旧 superpowers 设计/计划归档于 `docs/archive/superpowers/`，只读不改。

## 维护本文件

- 体量上限由 `scripts/checks/check-doc-budget.ts` 限制；新增规则先改现有条目，超限先删减或迁移。

## Agent skills

### Issue tracker

Issue 与 spec 记录在 GitHub Issues（ZRoger95/zidrinkwhat），通过 `gh` CLI 读写。See `docs/agents/issue-tracker.md`.

### Triage labels

使用默认五个 triage 标签：`needs-triage`、`needs-info`、`ready-for-agent`、`ready-for-human`、`wontfix`。See `docs/agents/triage-labels.md`.

### Domain docs

single-context：根目录 `GLOSSARY.md` + `docs/adr/`（按需懒创建）。See `docs/agents/domain.md`.
