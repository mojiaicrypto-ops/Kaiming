# 当前设计与实现验证记录

本页记录开明（Kaiming）各模块的验证基线、关键实现证据与边界，不定义协议。整理日期：2026-11-18。下一轮开发计划与未关闭风险见 [缺口登记](gap-register.md)。

---
本页记录开明（Kaiming）各模块的验证基线、关键实现证据与边界，不定义协议。整理日期：2026-11-27。下一轮开发计划与未关闭风险见 [缺口登记](gap-register.md)。
## 一、当前验证基线总览（截至 2026-11-27）

| 验证层 | 入口命令 | 当前通过规模与覆盖核心 |
|---|---|---|
| **服务端单元/集成** | `npm --prefix kaiming test` | **75 文件 / 786 用例通过**（SQLite WAL 接纳/认领/迁移至 v23、Pi 1.0 SDK 桥接、五领域工具、待办双向解析、交付快照与 Git 提交门禁、P3-2a 分配与 v23 迁移、真实 Git Worktree 创建/ff-only/branch_kept/Monorepo/根拒绝/task end 落地/provisioning 清理、步骤停稳唤醒、空闲按需扫描、报告重试结构账本、P3-3 专业并发计数、`codemode` 沙箱权限、P3-1 OS 沙箱与角色边界、模型失败分类与快照错误恢复等，含负向控制与变异自检） |
| **前端单元** | `npm --prefix kaiming/webapp test` | **21 文件 / 146 用例通过**（`slot.ts` 流式合并与重连去重、任务流程推导 `task-flow`、看板分组、模糊模型匹配、链接归属解析、提醒差分、输入失败横幅与终态等待、根错误边界等） |
| **类型与构建** | `npm --prefix kaiming run typecheck`、`npm --prefix kaiming/webapp run typecheck`、`npm --prefix kaiming run build` | 服务端与 webapp `tsc --noEmit` 零错误，Vite 生产构建产出 `web-static/` |
| **提示词契约** | `npm --prefix kaiming run check:prompts` | **15/15 通过**（9 份角色提示词与 `AGENTS.md` 按 G4 边界切片、无中日韩字符、装配顺序正确、40 个内部链接与锚点全部可解析） |
| **浏览器 E2E** | `npm --prefix kaiming run test:browser` | **Playwright 真实 Chromium + 真 Server 套件通过**（三屏导航、流式对话、提问答复、双击防重、断线恢复、项目看板、文件/报告画布、模型分层与思考等级、模型额度失败横幅与刷新保留、用量统计、会话归档、320/390px 窄屏无溢出等） |
| **真实模型探针** | `npm --prefix kaiming run check:{model,runtime,tools,backlog,workflow}` | `check:model` 4/4、`check:runtime` 4/4、`check:tools` 4/4、`check:backlog` 4/4、`check:workflow` 8/8（真实主管完成 `create → develop → review → test → settlement → end` 闭环） |

---

## 二、基础架构与早期工作包基线（2026-10-04 ～ 2026-10-22）

| 阶段与工作包 | 核心验证结论 | 归档记录 |
|---|---|---|
| **文档与提示词归一化** | 产品/技术契约统一 `read/write` Task、当前步骤成员聚合、Pi 原生历史续办与七角色英文提示词；独立上下文审阅通过 | `.kaiming/work/pi-native-normalization-20261004/`、`role-lessons-20261004/`、`testing-responsibilities-20261004/` |
| **P0 SDK 机制与真实模型** | PI-01/02/05/07/08 共 47/47 断言通过；证实 UI 适配器必须绑定且为普通对象（不能是类实例）；真实模型（deepseek-flash）问答往返 4/4 通过 | `.kaiming/work/kaiming-bootstrap-p0-20261004/`、`kaiming-real-model-20261005/` |
| **P1～P4 存储、RPC 与 React 单壳** | SQLite 去重认领与代次分类；同源 RPC + Cookie/CSRF + SSE 快照与增量缓冲；2026-10-21 合并为单一 React 19 外壳（`/`），按 `docs/design/tui/` 重写 | `.kaiming/work/kaiming-p1-store-dispatcher-20261005/`、`kaiming-p4-webui-20261008/`、`workbench-gaps-20261022/` |
| **v1 协议简化与 P7 模型配置** | 模型工具从 10 个收敛为 5 个，去模型版本令牌，复核绑定改为程序观察交付摘要；provider 私有存储（`0600`）、私有路径与项目边界守卫生效 | `.kaiming/work/simplify-v1-20261020/`、`kaiming-p7-model-config-20261010/` |

---

## 三、分阶段演进与实战排雷证据（2026-10-23 ～ 2026-11-14）

### 2026-10-23 Provider 命名/协议与会话命名

- **协议显式必选**：`config.save` 强制要求声明 `openai-completions` / `openai-responses` / `anthropic-messages`，不靠 Pi 推断（修复自定义 id 拒载与 `openai` 静默变 `openai-responses` 导致 400 的问题）。
- **显示名与编辑弹框**：schema v9→v10 新增 `providers.name` 与 `sessions.title`；支持修改 Provider（弹窗带焦点陷阱）与主管会话自定义改名（`session.rename`，空值回退首条发言派生）。
- **模型分层与目录选择器（2026-10-24 ～ 2026-10-26）**：
  - `model_overrides` 支持 `项目内角色 → 全局角色 → 项目默认 → Server 默认` 四层解析与 `config.clear` 恢复继承（schema v11）。
  - 支持思考等级 `thinkingLevel`（schema v12）与网关别名映射目录模型（`config.catalog` 模糊匹配，schema v13）。
  - **关键教训（I6）**：写给 `models.json` 的目录模型只复制能力事实（`reasoning`/`thinkingLevelMap`/`contextWindow`/`maxTokens`/`input`），**绝不复制 vendor 的 `api` 字段**，防止覆盖网关自身的传输协议；所有写给 Pi 的配置均由 `ModelRuntime` 读回断言。

### 2026-10-24 任务在对话里的渲染

- **顶部与转录分工**：顶部 `TaskStrip` 只保留流程链、耗时与暂停/继续，完成或取消后隐藏；实时成员状态唯一归口到转录末尾的任务清单 `TaskTodo`（按阶段-轮次分组，支持返工轮次 `×2` 与计划内未开始尾段展示），历史 `dispatch` 卡片折叠为单行。
### 2026-10-25 会话转录 TUI 化与工作流全量展示

- **终端流与尾部跟随**：全站等宽字体栈，用户行 `❯` 内联引导，发送即显示 `pendingEcho` 回显，会话非空闲全程显示 `chief-working` 指示；自动跟随改为按用户意图钉住 + `useLayoutEffect` 绘制前定位（消除高速流式输出脱离底部）。
- **统一文件与报告查看画布（U11）**：`files/FileViewer`（目录树 + `SourceView` 源码高亮行号 + `MarkdownView` 渲染/源码切换）+ 只读字节路由 `GET /api/v1/project-files/<projectId>/<path>`（拒绝路径穿越与指向项目外的符号链接）；文档与聊天中的项目内宿主绝对路径点击时自动转为画布内打开。
- **用量统计、上下文占用与主动压缩（2026-10-26 ～ 2026-10-28）**：
  - `usage_entries` 追加式账本（schema v14），每次 assistant `message_end` 刷新累计值，设置页三层结构展示项目/全局、按角色/按模型统计。
  - 状态栏实时显示 `已用 / 窗口 · 百分比`；支持全局主动压缩阈值（默认 70%，schema v16）与空闲时手动压缩（`session.compact`）。
- **外部 Agent 接入（MCP，2026-10-28）**：`src/mcp/` 同时支持 stdio 与 `/mcp` HTTP，每个项目固定一条 `channel='mcp'` 主管会话（schema v15）；进度推导 `task-progress.ts` 与前端 `task-flow.ts` 共用 `test-fixtures/task-progress.json`；Codex 与 Claude Code 实测走通 `delegate → status → read`。

### 2026-10-31 ～ 2026-11-05 主管会话连续性与交付门禁加固

- **主管连续性与步骤停稳唤醒（C6～C15）**：
  - 修复已结束 Task 清扫误杀主管排队用户消息（`7b8d9bc`）；暂停期允许主管运行只读/控制回合（`paused-chief-input-20261028`）。
  - 新增 `src/server/step-wake.ts`：当主管回合已结束而当前步骤成员随后停稳（或重启扫描发现已停稳）时，宿主按步骤成员输入集合去重投递一次 `system_notice` 唤醒主管；含 `interrupted` 成员时投递带 `task(op=recover)` 指引的恢复通知。
  - `settleStep` 等待期间标记 `hostWaits`，不计入主管自身的 stall/total 看门狗窗口（`b27093d`）；宿主为未传 `timeout` 的 `bash` 注入默认 600s 超时（`c382c3a`）。
- **反证门禁与验证档（2026-11-03 ～ 2026-11-04）**：D-04/D-05 确立 `visual` / `focused` / `broad` 验证档，标准代码独立 Test 必须包含真实失败的负向控制（negative control）或检查器坏样本自检，期望值必须源自验收或不变量（AC-46/47/49）。
- **更名与安全边界（2026-11-05 ～ 2026-11-06）**：项目统一更名为“开明（`kaiming`）”并完成存量数据库与 JSONL 书签无损迁移；上线宿主目录选择器 `fs.browse`、文件工具项目根目录边界守卫（`createFileBoundaryGuard`）、删除命令引号感知门禁与会话内“完全信任”选项（`deletion-gate.ts`，2026-11-11 收窄为仅真正删除命令触发）。

### 2026-11-06 · 评审 REPORT_MISSING 根因（suangua 现场）

- **现场统计**：suangua 项目 133 条 reviewer 输入中出现 22 条 `REPORT_MISSING`（16.5%）。其中 **21/22 属于指令形态问题**（主管派发指令只描述“输出 N 行结论”，未提 `agent_report`，模型打完正文即停）；**1/22 属于模型退化**（thinking 与 text 逐字重复后停止）。
- **已落地面**：`runner.ts` 在成员输入结束无对应 `expectedKind` 结果时记 `failed/REPORT_MISSING`（`c199154`），`guidance.ts` 指引原 Session 补交；`prompts/chief.md` 增加派发必写 `agent_report` 规则（`09f8f0a`）。程序层派发信封与同回合自动补交已列入下一轮 **P0-1**。

### 2026-11-06 ～ 2026-11-12 前端性能、待办重构与交互兜底

- **标签页隔离与流式渲染提速（2026-11-06）**：项目/会话选择迁入 `sessionStorage` 实现多标签页独立；`MessageItem` memo + `SessionStream` `rAF` 合帧将 300 行历史下的流式脚本耗时从 797ms 压降至 **178ms**。
- **待办 + 规格 + 设计流水线重构（2026-11-09，WP-1～WP-8）**：
  - 移除旧 9 状态需求模块，全面落地 `.dev/backlog.md`（双向解析、问题与警告分类、锁内写入）、Plan 验收必填与范围越界提示（`scopeDrift`）、`workKind` 四种完成链（`design`/`implement`/`document`/`investigate`，schema v17～v18）及 `/project` 看板。
  - 真实模型验证 `npm run check:workflow`（8/8）与 `npm run check:backlog`（4/4）全部通过。
- **会话归档、完成提醒与原始 question 兜底（2026-11-10 ～ 2026-11-12）**：
  - 主管会话支持归档与恢复（schema v19 `archivedAt`）；对话完成与新问题到达支持页内 toast 及浏览器系统通知（`reminders.ts`）。
  - `src/runtime/raw-question.ts`：当模型违规把 `<question …>` 打在纯文本末尾且同消息无工具调用时，宿主在 `message_end` 自动拦截转为持久交互并把答复送回同一 run。
- *历史注记（2026-11-10 ～ 2026-11-11）*：期间完成的 Agent 交付方法论公众号文稿、手绘插图及历史草稿清理属于内容发布工作（最终保留于 `articles/publish/agent-delivery-system-wechat-v2/`，历史过程可通过 `git show a7361c6` 查阅），不计入软件功能验收。

### 2026-11-13 ～ 2026-11-14 交付快照稳定化、空闲 CPU 治理与 codemode

- **Review/Test 交付按 `.gitignore` 稳定观察（2026-11-13）**：`ignoredProjectPaths` 改为对已观察路径分批执行 `git check-ignore -z --stdin`；未跟踪的 ignored 产物及 `.gitignore` 策略文件本身不进入代码 Review 绑定路径，结算清理构建物不再导致 `end` 误报交付变化；Git 存在但不可读时失败关闭。

### 2026-11-14 · 空闲调度成本治理（worker 按需探测 / 可用性快照 / 语句缓存）

- **根因与修复**：CDP CPU Profile 定位空载 1.56 核（148% CPU / 940MB RSS）源于 worker 每 250ms 扫描全部 346 个会话且每次 `isAvailable` 重刷 42 个 provider 凭据。修复为：① `Store.listRunnableSessionIds()` 只返回 `queued/processing/interrupted` 会话供 worker 探测；② `PiRuntimeFactory.isAvailable` 读内存快照，仅在配置文件 `(mtimeMs,size)` 变化时 `refresh`；③ Store 查询全面启用 `stmt()` 预编译缓存。
- **A/B 实测证据**：同数据副本 42s 空载窗口 CPU 从 **62s（148%）降至 0s**，RSS 从 ~940MB 降至 ~50MB；新增 `worker-idle-scan`、`availability-cache`、`store-statement-reuse` 单元与负向控制通过。

### 2026-11-14 · 报告重试预算（结构账本替代内容签名防线）

- **根因与决策**：11-12 的流式正则签名防线在 11-13 事故（settler `agent_report` 48 连败、developer 68 分钟退化）中拦截 0 次且消耗 CPU。删除全部内容签名正则，改为**纯结构记账（`src/runtime/model-output-guard.ts`）**：流式参数超 1MB 硬上限立即中止；单次输入内 `agent_report` 连续 5 次错误结果（schema/截断/16KB 超限/工具报错）触发 1 次隐藏纠正 turn 并清零连击，再 5 败以 `failed/REPORT_RETRY_EXHAUSTED` 终止（仅 `agent_report` 自身成功可清零连击）。`guidance.ts` 对该终态指引派发新会话，避免复发历史投毒。
- **证据**：单元 18 例（含变异自检与 200 种子对抗发生器）+ 集成 2 例 + 历史转录回放 **1003 个真实 input**（精准命中事故会话、健康流量零误杀）。
- **codemode 批量工具接入（2026-11-14）**：`PiRuntimeFactory.create` 预装 `createCodemodeExtension({ models: false })` 并仅对 `developer`/`tester` 开放 allowlist，嵌套调用共享同一权限、删除门禁与文件边界（`test/codemode-runtime.test.ts` 正负向控制通过）。

### 2026-11-18 · P0-1 派发信封与同回合补交（升级 R6）

- **根因**：派发只把主管自由文本 `instructions` 交给成员，成员要先花 2～3 个回合 `task(op=get)`/读 Plan 才开工；成员以纯文本结束（漏调 `agent_report`）即被判 `failed/REPORT_MISSING`，逼主管跨会话再派一轮（suangua 现场占 Reviewer 的 16.5%）。
- **实现**：`delegation-tools.ts` 新增纯函数 `buildDispatchEnvelope`，宿主把 Task 身份/目标、新建成员的计划路径与验收摘要（≤1500 字符）、范围核对、writeScope/引用、Review/Test/Settle 的最新上游报告与 `agent_report` 硬性收尾（review/test 需 verdict）写进 **Pi payload**；`task_sessions.instructions` 保持主管原话。`store.continueTaskSession` 接受可选 `inputPayload`，续办同样携带信封。`runner.ts` 新增 `recoverMissingReport`：成员正常停稳但无结果时先发一次隐藏补交提醒（`display=false`），补交成功即 `completed`，仍无报告才 `REPORT_MISSING`；隐藏 turn 类型统一收敛到 `model-output-guard.ts` 的 `isHiddenInternalTurnEvent`，浏览器流与历史重载都看不到。
- **证据**：`test/delegation.test.ts` 断言 instructions 列为原文而 payload 含信封、Review 阶段带上游 implementation 路径；`test/runtime.test.ts` 正向自愈（prose → 提醒 → `agent_report` → `completed`，1 条结果、提醒 `display:false`）与负向控制（两次纯文本 → `failed/REPORT_MISSING`、历史中提醒恰好 1 次、含 verdict 指引）；独立 Test 以删掉唯一调用点的变异验证正向用例真的变红并逐字节还原。定向 3 文件 99 用例、关联 5 文件 133 用例、`tsc --noEmit` 通过。独立 Review 结论 pass，唯一 minor（纯等待路径也计算信封）已修复。
- **边界**：补交每输入最多一次，不重放工作；服务端丢弃隐藏 turn 只有谓词单测 + 一行接线，没有端到端断言（登记为覆盖缺口）；`recoverMissingReport` 的六个短路条件各自没有独立用例（改动它们只会多/少一次无害提醒）。

### 2026-11-18 · P0-3 委派等待窗口与唤醒闭环（关闭 C8）

- **根因**：`dispatch` 缺省只等 120 秒，而 C10 已把 `settleStep` 排除在主管看门狗之外——2 分钟超时只是让主管在长开发/测试中反复跑空名单回合。另外三条转换会让当前步骤停稳却不产生 run outcome：`task.control(resume)`、`session.input.stop` 停掉 queued 成员、`session.recovery.resolve` 关闭 interrupted 成员；它们都不触发宿主唤醒，主管要等用户开口才继续。
- **实现**：`delegation-tools.ts` 缺省等待改为 600 秒、上限 1_800 秒（下限 1 秒不变）。`write-methods.ts` 新增 `wakeSettledStep`：沿用 `wakeForSettledStep` 的全部去重/忙/Task 状态规则，成功时使主管会话失效并在 queued 停止路径立即 `notify()`；wake 抛错不会让已完成的转换变成 RPC 失败。主管回合内自己调用 control/recover 不另行唤醒（它正在 processing，结果必为 `chief-busy`）。
- **证据**：`test/server-write.test.ts` 三条正向路径各断言恰好一条 `notice-step-*`、其 `taskId` 属于本 Task、主管会话被 invalidate；负向控制两条——同步骤仍有 queued 成员时零通知、Task 暂停时零通知。`test/delegation.test.ts` 断言缺省 600_000 与上限夹取 1_800_000。独立 Test 逐条删除三个唤醒调用点，对应用例均按预期变红并逐字节还原；把 `UNSETTLED` 改成只认 `processing` 时负向控制变红。定向 4 文件 59 用例、`tsc --noEmit` 通过。独立 Review 结论 pass，四条 P3（停止路径漏 `notify`、invalidate 未测、暂停负向缺失、R3 路由措辞）均已修复。
- **边界**：wake 抛错分支只靠代码检视；pause/cancel 与 `input.taskId === null` 短路没有 RPC 级用例；主管在回合内用 `task(op=recover)` 关闭中断成员后若直接结束回合，仍属既有空档（唤醒发生时主管已在 processing），不改动。

### 2026-11-18 · P0-2 结算单写对齐（磁盘正文权威）

- **根因**：`agent_report` 强制 `body` 必填，且结算文件内容与参数不一致即 `VERSION_CONFLICT`，逼 Settler 把数千字 Markdown 逐字塞回 JSON 参数——11-13 事故（48 连败）的直接诱因。
- **决策与实现**（与用户确认）：写 Task 的 `<taskId>/<sessionId>/settlement.md` 已存在且非空时，它就是唯一正文——`body` 可省略、传了也不生效、磁盘字节不被改写，结果带 `bodySource: 'disk'`；文件缺失或为空时仍要求非空 `body` 并写入（`bodySource: 'param'`）。`resultId`、`bodyRef`、写盘与回读统一使用 `effectiveBody`，`VERSION_CONFLICT` 分支删除。`runner.ts` 的补交提醒与重试纠正 turn 共用 `reportFields`：结算成员被告知“已提交的 settlement.md 即正文，仅文件缺失时才传 body”。`settler.md` 流程块、`specialists.md` 与 S6 结算序列同步，不再要求正文。
- **证据**：`test/report.test.ts` 磁盘权威（省略 body → 记录、`bodyRef.sha256` 等于文件摘要、文件 inode/字节不变；传入不同 body 仍以磁盘为准）与负向控制（无文件/空文件省略 body → `INVALID_ARGUMENT` 且零结果；非结算种类仍要求 body）；`test/runtime.test.ts` 真实 Pi + stub 端到端——settler 不带 body 调 `agent_report` 通过 schema 校验并落盘（回退 schema 即失败），以及两次纯文本仍记 `REPORT_MISSING` 且提醒恰好一次、指向 settlement.md。独立 Test 的四个变异（参数优先、`body ?? diskBody`、去掉磁盘读取、去掉提醒分支）均按预期变红并逐字节还原；定向 4 文件 107 用例、`check:prompts` 15/15。独立 Review 结论 pass；三条阻断性发现（schema 无负向控制、其余注入提示仍索要正文、纠正 turn 仍称 body 必填）已修复。
- **边界**：结算文件“已写未提交”仍被接受——工具不核对 Git，提交由完成门禁检查（非目标）；磁盘读取与写盘守卫之间存在理论 TOCTOU（既有模式，窗口可忽略）；prompt 正文按进程缓存，`settler.md`/`specialists.md` 改动需重启 workbench 生效。

### 2026-11-18 · P1-1 Task 级脏基线（脏工作区交付隔离）

- **根因**：Task 创建前就脏的文件被当成该 Task 的改动——范围越界清单、Review/Test 交付快照与完成提交门禁全部包含它，`task(op=end)` 因此拒绝收口一个从未碰过该文件的任务，与「无关脏文件保留且不阻塞完成」直接冲突。
- **实现**：写 Task 创建时快照当时 Git 已脏文件的**内容摘要**（`tasks.dirtyBaseline`，schema v20；只含本项目目录内、交付遍历会观察到的普通文件——符号链接、FIFO、`node_modules`/`.git` 与普通 Task 的 `.dev/**` 不进基线；设计 Task 额外记录 `.dev/product/**`、`.dev/technical/**`）。摘要未变的继承文件从范围核对、Review/Test 快照（含设计绑定与 Test 复用的旧路径清单）、完成重算与提交门禁中一致排除；摘要一旦变化即进入本 Task 交付，若变化发生在复核之后，完成核对要求重新复核（限定在复核真正能覆盖的路径：代码文件 / 仅文档交付的文档 / 设计 Task 的设计产物；结算输出、`.dev/**` 与 `project.initialize` 的知识入口永不触发重审）。`changedProjectPaths` 只返回项目相对路径，monorepo 兄弟目录的脏文件不再被散列成假文件。
- **证据**：`test/store.test.ts` v19→v20（真实旧行保留、NULL 不过滤、新值往返）；`test/deliverable.test.ts` 捕获/释放/NULL/目录前缀/三种复核绑定与设计产物捕获；`test/git-commit-gate.test.ts` 端到端——继承文件未提交时 `end` 通过且文件字节保留、Task 改动继承文件后进入越界并拒绝收口、复核后更改要求重审、结算输出与知识入口改写不要求重审、仅文档交付仍绑定文档；`test/report.test.ts` 复核/Test 复用/设计三个快照分支；`test/server-read.test.ts` `task.get` RPC；`test/design-completion.test.ts` 复核与完成重算同一规则。独立 Test 对每个过滤点做删除式变异，全部由 shipped 用例按预期变红并逐字节还原；定向 6 文件 127 用例、全量 **66 文件/661 用例**、`tsc --noEmit` 通过。独立 Review 三轮（needs_fix → 重审 → pass）：首轮发现设计完成重算未过滤、复核后变化逃逸、两个过滤点无变异敏感用例、迁移无旧行、monorepo 兄弟路径；次轮发现重审域过宽（结算输出不可满足）；末轮发现知识入口在仅文档交付下形成永久阻塞，均已修复并复验。
- **边界**：`delegation-tools` 信封范围行与 `task-tools` `updateOp` 的基线传递没有专测（单参数透传，行为已在 create/get 与 `task.get` RPC 钉住）；迁移后旧 Task 无基线即恢复旧行为，不做历史回填；不试图区分「人改」与「Agent 改」，内容变化即视为本 Task 变化；Prompt/行为均随进程重启生效。

### 2026-11-18 · P2-2 主管会话 Fork（原 F1）

- **需求与机制**：在一条主管会话里讨论出多个方向时，把当前对话上下文复制成新会话并行推进，原会话及其 Task 归属不受影响。采用 Pi 的 `SessionManager.open` + `createBranchedSession(leaf)`：只复制当前分支，新 JSONL 头部记录父会话，源文件字节、mtime 与绑定不变；不使用整文件 `forkFrom`，也不做运行期 fork。
- **实现**：`session.fork(projectId, sessionId, title?)`（写方法）：源须为本项目 chief、无 queued/processing/interrupted 输入、已有持久化历史且文件存在（分别 `INVALID_ARGUMENT` / `WORKSPACE_BUSY` / `HISTORY_UNAVAILABLE`）；允许源仍有未结束 Task，新会话 `currentTaskId`/`channel` 为 null、无输入/交互/授权。标题缺省为「源标题 + `(fork)`」（源自定义名或首条用户输入首个非空行，为后缀留位）；显式 `title` 归一化空白后使用、不加后缀；上限 60 个 UTF-16 单元（与 `session.rename` 及 rail 同一口径，不劈代理对），`titleOf` 同步改为同一单位。分叉点取文件当前 leaf（记录中的 branchEntryId 可能落后于压缩）。先复制文件、再在同一事务写 session + binding，行失败删除文件不留孤儿。`s-<12 hex>` 对齐既有会话 ID。前端会话列每行加「⎇」，成功后刷新并选中副本、toast 确认，拒绝时显示服务端原因。
- **证据**：`test/server-write.test.ts` 新增 23/23|817 用例|8 例——真实历史 fork（源文件字节不变、binding 不同、副本经 `session.messages.list` 可读、两侧各发一条互不串扰）、源带未结束 Task 仍可 fork 且副本不继承、空/无历史/忙(processing 与 interrupted)/非 chief/跨项目拒绝且零新行、缺历史文件 `HISTORY_UNAVAILABLE`、标题后缀保留与显式标题（含 astral 不劈开）、行写入失败不留 JSONL。`browser/session-fork.spec.ts` 真实浏览器：一轮对话后点「⎇」→ 出现 `… (fork)` 并选中、副本可读回复；新空会话 fork 显示 `Not forked` toast；`browser/smoke.spec.ts` 10/10 不回归。独立 Test 变异（busy、hasHistory、复用源文件、去掉 unlink、截断副本）全部由 shipped 用例按预期变红；webapp 137 用例、build、服务端 `tsc --noEmit` 通过。独立 Review 两轮（needs_fix → 修复 → pass）。
- **边界**：快速双击「⎇」可产生两个 fork（每次新 requestId，无 in-flight 守卫）；浏览器拒绝 toast 只覆盖空会话原因；头部血缘不在会话列展示（仅 JSONL header）；无分支树 UI；不做历史回填。

### 2026-11-18 · P2-4 项目页密度与阶段显示

- **问题**：项目页卡片把完成链画成四个胶囊并重复展开切片编号，四列在 1080 宽度下每列约 250px；待设计确认的切片没有领取 Task，`flowChain` 只看 `openTasks`，于是显示尚未开始的实施链（Plan 高亮），与“待设计确认”矛盾。流程带用六个描边块，与列头重复计数。
- **实现**：`activeWork` 先取未结束领取 Task，否则取仍在进行、产出该切片的 design Task；阶段链与工作类型都由它推导（待确认切片显示设计链并按真实 phase 高亮）。卡片保留编号、两行标题、阶段链与一行元信息；切片编号只在详情抽屉。直接工作移到流程带之后；内容区加宽到 1320，流程带改为带分隔线的摘要行，阶段链改为三态文本，卡片/列间距放宽（U6 同步）。
- **证据**：`webapp/test/project-model.test.ts` 15/15（待确认设计链、领取优先、结算后忽略产出 Task、待确认切片进就绪）；webapp 140/140；`browser/project.spec.ts` 等 project 相关 16/16；`test/backlog-rpc.test.ts` 8/8。真实 CharKeep 数据下设计完成前后两种状态都观察到：设计进行中 11 条切片在“就绪”并标“待设计确认”、直接工作显示 `t-2dbe518eeb45 · Design · Review · Running`；设计结算后卡片回到实施链 `Plan→…→Settle`，11 条仍在“就绪”，直接工作区随 Task 完成消失。抽屉保留来源与产生它的 Task；被拆分原条目才显示 `split into …`。
- **边界**：分列语义未改（“设计中”仍只统计被领取的条目；从对话发起的整项目设计属于直接工作）；不新增请求、状态或存储。设计 Task 未领取任何条目时（本次 CharKeep），11 条切片不再各自显示“10 slice(s)”——它们不是拆分来源；卡片“切片数”只属于被领取并拆分的原条目。
- **补充（拆分去向）**：`backlog.list/get` 的 `splitInto` 只对“被该设计 Task 领取的原条目”计算；设计产出的切片不再把兄弟切片列为自己的拆分去向，仍通过 `producerTasks` 指回设计 Task。`test/backlog-rpc.test.ts` 覆盖原条目列出 B-7/B-8、切片自身为空；改回按全部关联 Task 计算时该用例变红。
- **补充（待确认切片分列）**：分列仍按 BL-04：“就绪”要求规格引用。由未结束设计 Task 产出、尚无引用的切片留在“想法”，但卡片标“待设计确认”并按产出设计 Task 的真实阶段显示设计链（不再显示未开始的实施链）；单元用例锁定“想法 + awaitingDesign + 设计链”，去掉该判定时用例变红。
- **复核收口**：计划中的阶段链改为纯文字三态并去掉 `opacity`（实测深/浅色 5.22:1 / 4.62:1，满足 U7）；撤销“无规格引用也进就绪”，这类切片留在想法但保留“待设计确认”与设计链（用例锁定）；卡片“等你决定”改看 `activeWork`（含未领取的产出设计 Task）。

### 2026-11-18 · P2-5 待办详情正文编辑器

- **问题**：待办抽屉的正文 textarea 复用了 `.inp` 的固定 32px 高度，rows 不生效，正文实际只有一行可见；规格引用同样如此，抽屉固定 560px。
- **实现**：32px 只属于单行输入，`textarea.inp` 高度自适应并多行排版；正文编辑器至少 `max(240px, 34vh)`；待办抽屉宽 `min(760px, 94vw)`（≤560px 全宽）。
- **证据**：真实 CharKeep 项目实测 1440×900 下抽屉 760px、正文 695×306、规格 96px；390×844 下抽屉全宽、正文 357×287、无横向溢出。`webapp` 140/140、project 浏览器 16/16 通过。

### 2026-11-18 · P2-6 设计目录可见性与 backlog edit 语义

- **问题**：设计完成门禁只读 `.dev/product/`/`.dev/technical/`，但这两条路径只写在 designer 正文；主管据此把设计写进 `.dev/specs`/`.dev/tech` 后被门禁拒绝。backlog 工具描述把 add/close/edit 统称为“Writes allocate ids…”，主管误以为 `edit` 会刷新更新时间并绑定设计 Task。
- **实现**：base v6 固定写明知识目录；chief v8 写明设计门禁路径与切片写入通道；backlog/project 工具描述改准确；design+designer 派发信封追加同一条宿主事实。存储行为未改：`edit` 仍是纯文本替换，不新增 op。
- **证据**：design designer 信封含目录门禁与 add/edit 说明，developer 与 reviewer 信封不含（负向对照）；chief 装配文本包含目录与门禁句，且不包含 designer 的 “Default responsibilities”（说明来自 base）。`delegation+context` 32/32、`backlog-tools+task-tools+project` 42/42、`tsc`、`check:prompts` 15/15。提示词需重启 workbench 后生效。

### 2026-11-19 · P0-4 主管只读 inspect 与 Review 后新增文件门禁

- **问题**：主管没有 `write/edit`，但保留 `bash`；主管一条 bash 可写完 25 个文件，然后不建 Task、以纯文本结束回合，宿主判 `completed`，所有 Task 门禁一次都不触发。另一个同级漏洞：Review 之后新增的交付文件不在 `reviewed.paths`，摘要复查与 inherited 复查都看不到，`task(op=end)` 仍可放行。
- **决定**：用户拍板 B+ —— 去掉主管 bash，换成宿主只读 `inspect`；用 `task(op=end)` 的“Review 后新增可评审文件”校验替代跨回合 Git 账本；提示词写明免打扰授权不等于跳过 Task。
- **实现**：`tool-sets` chief = read/grep/find/ls/inspect（其他角色 denied inspect，paused/read 仍保留它）；`inspect` 以 `execFile` 执行固定 argv，只允许 status/log/diff/show/rev-parse，禁 ext-diff/textconv/fsmonitor 与可选锁，模型不能传 flag；结算提交归 settler。`deliverable.newReviewableDeliveryPaths` 在 `store.completionBlockers` 中检查当前交付路径减去 Review 路径（排除 baseline、按 Task 类型过滤、候选才查 gitignore），无 Git 同样生效。chief v9 增加免打扰语义。
- **证据**：`test/inspect-tool.test.ts` 6/6（固定 argv、bad rev/path、真实仓库只读：status/HEAD 前后不变、非仓库报错、仓库配置的 external diff/textconv/fsmonitor helper 不执行）；`inspect-tool + tool-sets + report + runtime + deletion-gate-runtime` focused 107/107；全量 67 文件 683/683；`tsc`；`check:prompts` 15/15。独立 Test 用 7 条变异（加回 chief bash、放开 bad rev、去掉 fsmonitor 抑制、清空新文件检查、去掉 baseline 排除、去掉 ignored 过滤、把 docs 当代码交付）逐一确认对应用例按预期变红。Review 后新增代码文件、设计产物、无 Git 项目均被报告，settlement 文档、ignored 构建产物、未变的 inherited 文件不误报（`report.test.ts` 5 例）。提示词按进程缓存，重启 workbench 后才生效。
- **边界**：不引入跨回合写入账本；未回填已有脏工作区的历史；`inspect` 不是沙箱。2026-11-21 的 A 条目已恢复主管观察 shell（带 HEAD/工作区审计），P0-4 的“主管没有 shell/写能力”不再是当前契约；本条的 Review 后新增文件门禁仍然有效。

### 2026-11-19 · P0-5 交付收敛：结算遗留、验证档上限与信封注入

- **问题**：结算条款要求把 leftover 写成 `backlog(op=add)`，与“用户明确要求才记待办”冲突；aisuangua 的 t-ec18b49b852e 据此把测试超时、历史页视觉偏差、刚登记为“不做视觉回归”的页面和一行文档缺漏记成 B-1～B-4。同一 Task 的 Plan 头部写 `focused`，验证配置和派发却要求全量单测与全站视觉，成员照做后扫出无关脏文件；用户说“全部补做”时又把上一轮无关未提交文件并进同一个 Task。
- **决定**：用户 2026-11-19 要求不再切分，按一个 Plan 全部落地。结算遗留语义收窄到“本次范围内未完成、需要继续”；验证档是上限，Plan 的验证配置和派发不得为 visual/focused 加全量；一个 Task 一个目标；交付完成后不提议立刻开新 Task。
- **实现**：`plan-contract` 解析独占一行的 `verification profile`（值后可带说明；围栏按 CommonMark 字符/长度配对，4 空格缩进视为代码）；implement Task 派发 developer/tester 时信封注入档位、该档允许范围和“派发不得加码”；无声明按 focused。chief v10、settler v3、developer v6、tester v5 与 BL-02/BL-13、D-04/D-07、G2/G4/G5、AC-23、S6、README、journeys 同步；`guidance.ts` 的 settle 指引不再要求 `backlog(op=add)` 记 leftover；backlog 工具描述补规格引用格式与 add 范围。无 schema、无新 op、无宿主命令文本审查。
- **证据**：`plan-contract 12/12`、`delegation 27/27`（含声明/无声明注入、reviewer/design/document 负向对照）、`guidance 1/1`；全量 68 文件 690/690；`tsc`；`check:prompts` 15/15。独立 Review 首轮 NEEDS_FIX（settle 指引与四处文档仍要求把 leftover 记为待办），修正后复核；独立 Test 首轮 passed 并给出围栏配对/缩进代码的 false positive，修正后重测。提示词按进程缓存，重启后生效。
- **边界**：不阻止主管在派发文字里写全量命令（宿主不做自然语言审查）；不做 backlog 存储层的特判；`add` 仍支持设计切片与用户明确要求。

### 2026-11-19 · 会话列行内动作收纳

- **问题**：240px 会话列每行常驻最多 4 个动作（改名/分支/归档/清理），约 110px 被按钮占走，标题与日期在剩余宽度里截断；用户截图指出“按钮占据位置太长”。
- **实现**：动作包进 `.sx-group`，静止 `max-width: 0; overflow: hidden`，行悬停、键盘 `:has(:focus-visible)` 或清理确认态展开到行宽（`max-width: 100%`），`hover: none` 触屏常驻；按钮的键盘焦点改为内嵌 accent 环，避免被组裁剪。行为、testid、事件与当前会话排除不变；浏览器用例在点击动作前先悬停所在行。
- **证据**：真实 Chromium 四个受影响的用例通过（改名、清理含忙会话拒绝、归档/恢复、分支）；静止组宽 0、悬停 111.31px 无裁剪；确认态 161.89px（内容 162px，亚像素差），按钮右边 = 行右边 227 < 列右边 240；`hover: none` 下计算值 `max-width: none`；`webapp` typecheck/build 通过。独立 Review 首轮 NEEDS_FIX（确认文字被 148px 上限裁剪、焦点环被 `overflow: hidden` 裁掉），修正后复核。
- **边界**：未加菜单/弹层状态；悬停展开期间标题临时截断是取舍；触屏移动端形态仍按缺口登记 M1–M5 重做。

### 2026-11-20 · 验证档结构化与最小充分验证

- **问题**：`focused` 必须独立 Test 的规则与 `chief.md:51` 只给“API E2E / 浏览器 E2E”两个入口，使小改动被派成整套端到端；同时 `verification profile` 只靠 Markdown 正则识别，`Verification profile: **broad**` 不匹配（本仓库 P0-1～P1-1 的 Plan 都这么写），broad 被信封静默降为 focused。`task(op=create)` 只有 `requiresTest`，档位不是程序事实。
- **决定**：用户 2026-11-20 拍板方案 C：保留 visual/focused/broad 三档与 focused/broad 的独立 Test，只锁死“能观测被改契约的最小真实入口”；档位升级为 Task 结构化字段；开发者的变异只用于自己的 TDD，只读 Tester 用非法输入/越界请求/错误预期做负证。
- **实现**：Store schema v21 增加 `tasks.verificationProfile`（SCHEMA_SQL 与迁移同时具备）；`task(op=create/update)` 对 implement 必填档位，校验 `visual↔requiresTest=false`、`focused/broad↔true`，Plan 声明（允许 bold/italic/反引号）不一致即拒绝；旧 Task 只改 Plan 并新增声明时要求同时给出结构化档位；派发信封读 Task 字段，旧行回退 Plan 并标明来源，验收行与上限句明确覆盖 `## 验收`/`## 验证`。chief v11、developer v7、tester v6、reviewer v6、D-04/D-05、G2 同步；无新档、无自然语言审查。
- **证据**：`tsc` 通过；全量 68 文件 697 通过；`check:prompts` 15/15；`task-tools`/`delegation`/`store`/`plan-contract` 定向通过（含旧行三条路径、v20→v21、bold 解析）。独立 Review Round 1 NEEDS_FIX（旧行仅改 Plan 可形成 broad 无 Test），修复后 Round 2 PASS；独立 Test passed：真实 task 工具覆盖创建拒绝矩阵、旧行 update、派发来源与上限句、迁移与解析器，并在 `/tmp` 副本删除旧行守卫后对应用例按预期变红（`test.md`）。
- **边界**：宿主不审查 Plan/派发的自然语言，验收原文仍下发；实际约束依赖档位上限句与冲突报告。旧 Task 不回填；生产库未迁移；提示词按进程缓存，重启后生效。

### 2026-11-21 · A — 主管恢复观察 shell + HEAD/工作区审计

- **问题**：P0-4 为堵“主管不建 Task 用 bash 偷改项目”把主管 shell 整个拔掉，结果是 ssh/端口/容器/日志/git-ignored 本地 env 的日常排障也必须建 Task、派 member、走 Review/Settle；aisuangua 出现过查一个端口 5 分钟、为一条 `ssh ss -ltnp` 开 implement Task 的现场。根因是把“shell 可写”与“shell 可观察/运维”当成同一件事；read Task 又会过滤所有角色的 bash，所以给 investigator 加 bash 并不能修复那次 read Task 的卡壳。
- **决定**：用户 2026-11-21 选 A（沙箱以后再说）：主管恢复 `bash`，只用于观察/运维；不持有 write/edit；read Task 与 paused hold 仍过滤 bash；每次主管 bash 后由宿主比较 HEAD/status/脏内容并告警；主管会话另对 commit/历史改写/工作区丢弃命令询问；investigator 保持只读。
- **实现**：`tool-sets` chief = read/grep/find/ls/bash/inspect；`shell-audit.ts` 读 `rev-parse --show-prefix`、`rev-parse --verify HEAD`、`status --porcelain -z --untracked-files=all --no-renames`、`diff --binary HEAD` 与未跟踪文件 lstat；HEAD/status/脏内容/未跟踪标记任一变化即在工具结果追加 `chief shell audit` 并标 `isError`，不阻止、不回滚。git 调用 5s/16MB 上限；失败标 `limited` 并回退 HEAD/status；无 git 返回 null。`deletion-gate` 新增 `guardHistory`：主管对 commit/merge/rebase/cherry-pick/force-push/reset-hard/checkout--|./restore 询问，默认表对其他角色不变；`Trust all` 仍绕过门禁，但不绕过审计。`runner` 只为主管安装审计并开启 `guardHistory`。chief v12、G1/G2/G4、install/README 安全边界同步；提示词按进程缓存，重启后生效。
- **补强（Review）**：`status` 失败不再静默返回 null，而是 `statusAvailable:false` + `limited` 的观察并追加非错误提示；审计首句改为“project state changed while this command ran”，避免把并发成员/后台写入归因给当前命令；新增 developer `git commit` 不询问的运行时负向对照；中文 README 的角色权限行同步。
- **证据**：`test/shell-audit.test.ts` 12/12（干净、已脏文件二次编辑、未跟踪新增/修改、commit、ignored、子目录项目、无 git、status 不可读、单侧 status 失败不伪造变化、HEAD 不可读不比较、扩展告警/`isError`）；`tool-sets` 15/15、`deletion-gate` 11/11、`deletion-gate-runtime` 5/5（含 developer `git commit` 不询问的负向对照）；`runtime.test.ts` 新增真实 Pi 用例（主管 bash 改 tracked 文件→审计告警；只读 `git status` 不告警；主管 `git commit` 询问并拒绝）；全量 69 文件 717/717；`tsc`；`check:prompts` 15/15。独立 Review 首轮 5 项、二轮单侧 status/HEAD 与命令替换门禁均修复，三轮 PASS；独立 Test PASS（frozen tree 43/43 focused、717/717 full，含 6 组变异与负向对照，见 `.dev/work/chief-shell-audit-20261121/{review,test}.md`）。
- **边界**：审计不是沙箱，不能阻止修改；只覆盖本地项目根内、git 可见的状态。并发成员写入、`nohup` 后台、`ssh` 远端、`.git` 内部与 ignored 文件不被归因；未跟踪文件只比较 size/mtime；超大脏树可能 `limited`。`git commit` 的文本门禁可被 `ssh host 'git commit'`、`sh -c` 等绕过，HEAD 审计只让本地提交可见。需要“物理上改不了”时走后续 OS 沙箱方案。

### 2026-11-23 · P3-1 OS 执行沙箱与角色边界

- **问题**：P0/A 之后主管与专业角色的 `bash` 仍与启动用户同权限，文件工具边界只覆盖 read/write/edit/ls/find/grep；主管的 HEAD/status 审计只能事后可见，不能阻止项目源码或 `.env` 被读/写。产品 P-05 已确认执行沙箱目标，但实现缺失。
- **决定**：用户 2026-11-23 确认 `auto|strict|off`：`auto`/`strict` 缺后端或启动探针失败即 fail-closed，只有 `off` 允许无沙箱并显示「保护已关闭」；`auto` 与 `strict` 仅 Docker socket 不同，二者保留网络与 SSH agent；主管只读、设计/开发/测试 workspace-write + `.git` 只读、结算 `.git` 可写/hooks 只读、审核/调查/read 无 bash；工作台加载的 `.env` 精确屏蔽，项目自身 `.env` 不误伤；主管 history 命令在只读沙箱下直接拒绝，不弹确认。
- **实现**：新增 `os-sandbox.ts`（策略、真实探针、macOS SBPL、Linux bwrap、精确文件 stub、env allowlist）；`runner` 以原生 `createBashToolDefinition` 覆盖内建 bash，覆盖 `codemode` 嵌套调用；`deletion-gate` 增加 `historyCommandReason` 与 `readOnlySandbox`；`registry` 绑定 `cwd`/`sandboxKey`；`server/main` 在启动时构建运行时，`session.get`/`stream.prepare` 返回实时 `sandbox`，历史 `effectiveConfig.sandbox` 仅审计；`StatusBar` 显示实时徽标；`setup.sh`/`start.sh`/`package.json` 处理新数据目录 `.env` 与旧位置兼容；README/install/G1/runtime-contract/ui-design 与 chief/designer/developer/tester 提示词同步。
- **证据**：`test/os-sandbox.test.ts` 11/11（真实内核：私密读、精确 `.env` 读写、项目外写、自举嵌套、developer `.git` 只读、settler commit/hooks、linked worktree settler commit、私密 Unix socket、nohup 后台完成、env allowlist、缺后端 fail-closed、伪 executor 探针）；`tool-guard` 15/15、`deletion-gate` 13/13、`runtime` 63/63、`server-read` 26/26、`server-stream` 13/13、`codemode-runtime` 4/4、`registry` 1/1、`workbench-entry` 6/6；全量 71 文件 735/735；`tsc`、webapp typecheck、`npm --prefix kaiming run build`；浏览器 `browser/sandbox-status.spec.ts` 2/2（off/auto 徽标）；`check:prompts` 15/15。独立 Review 首轮 NEEDS_FIX 的 6 项、linked-worktree settler 项均修复并复审 PASS；独立 Test 结果见 `.dev/work/p3-1-os-sandbox-20261123/{review,test}.md`。
- **边界**：Linux `bwrap` 本机未安装，代码路径（精确文件 stub、挂载顺序、strict Docker）未在本机执行，探针会 fail-closed；网络、SSH、Docker（auto）、项目 `.env`、home 其他密钥和远端副作用不在边界内；macOS 不清理 `nohup`/`setsid` 孤儿进程；模式是服务端启动变量，无前端动态切换；提示词缓存需重启。它不是恶意代码隔离，不可信仓库使用容器/VM/独立用户。

### 2026-11-24 · 模型失败可见性与恢复

- **问题**：prepdex 的真实主管会话已持久化多条 `MODEL_ERROR`（Kiro `429 ... MONTHLY_REQUEST_COUNT`），但浏览器只显示用户消息；空内容的 assistant error 消息被转录过滤，`lastInputError` 不存在，失败输入又被提醒系统当成“对话已完成”。用户看到的是没有原因的空屏。
- **实现**：新增纯分类器 `runtime/model-error.ts`，把额度/限流/凭证/上下文/未知错误映射为 `MODEL_QUOTA_EXHAUSTED`、`MODEL_RATE_LIMITED`、`MODEL_AUTH_FAILED`、`MODEL_CONTEXT_EXCEEDED`、`MODEL_ERROR`，服务商原文保留；`runner` 存真实分类；`session.stream.prepare` 返回最新 failed 输入的 `lastInputError`（未关闭的成员 interrupted 也可显示；主管 watchdog 中断先被宿主记为 stopped，仍走恢复路径；旧 `MODEL_ERROR` 在读取时分类，无需迁移）；Pi `message_end` 错误与运行终态发布顶层 `input` SSE 帧；快照与真实帧分别覆盖刷新与实时。前端 `slot` 持有错误并忽略旧输入迟到帧，`agent_end` 后等待终态帧再允许完成提醒，`InputErrorNotice` 显示双语分类句、服务商原文和模型设置入口；根 `ErrorBoundary` 把渲染异常变成可读错误页和重新加载。
- **证据**：`test/model-error.test.ts` 5/5（真实 Kiro 月额度样本必须归额度；`429 Rate limit reached ...` 必须归限流；401/上下文/未知 negative control；详情截断）；`runtime` 月额度真实 stub 用例通过；`server-stream` 快照持久化/清除旧分类通过；webapp focused 43/43（`slot` 终态等待、提醒、边界 markup）；全量 72 文件 742/742、前端 21/146、两套 typecheck、构建、`check:prompts` 15/15；浏览器 `browser/model-error.spec.ts` 1/1（额度横幅、无完成提醒、刷新仍可见、设置入口）；既有完成提醒用例 1/1。全量浏览器为 74/76；失败是既有 acceptance 的 task-create 用例缺少 `verificationProfile` 与状态栏宽度注入用例，均不作为本次通过证据。真实 prepdex 数据用于问题定位；未用其真实凭证重放。
- **边界**：不自动重试、不换模型、不把 provider 失败改成成功；provider 自身的重试可能让错误横幅晚于首次 429 出现；分类只基于 provider 文本，未知仍保留原文。`ErrorBoundary` 只覆盖 React 渲染异常，事件处理器/网络错误走各自 banner/toast；本次未做全站故障注入。

### 2026-11-25 · 宿主 GUI 取证 tool

- **问题**：P3-1 后 tester 沙箱内的系统 Chrome 会在 `ProcessSingleton` 创建 socket 目录时失败，`screencapture` 也被 macOS TCC 拒绝；桌面窗口、托盘图标和菜单栏因此只能间接验证。把 `screencapture` 移到宿主 tool 并不能自动获得 TCC，必须有持有 Screen Recording 权限的签名进程。
- **实现**：新增宿主侧只读 `gui` tool，固定 `screen/region/window` 目标，参数边界与跨目标字段在 TS 侧校验，PNG 走既有附件存储并返回 image 内容块；通过 LaunchServices 启动 `kaiming/native/GuiCapture.app`，helper 只接收固定 argv 并调用 CoreGraphics。`tester/developer` 获得 `gui`（read Task 保留），其他角色不获得；不修改 OS 沙箱、不启动 Chrome、不执行任意命令。新增 `kaiming/native/{gui-capture.swift,Info.plist,build.sh}` 与 `npm --prefix kaiming run build:gui`；G1、tester v8、developer v9 与 TCC 说明同步。
- **证据**：`gui-tool` 8/8（screen/region/window 校验、未知/跨目标字段、固定 argv、附件、TCC/helper/缺图错误、非 macOS）；`tool-sets` 16/16（tester/developer 有 `gui`，其他角色无，read Task 保留）；`external-tools-runtime` 6/6（真实 Pi 运行时 tester 的 activeTools 含 `gui`，非法 region 在 helper 前返回 `INVALID_ARGUMENT`）；全量 73 文件 752/752；`tsc`；`check:prompts` 15/15；`bash kaiming/native/build.sh` 编译并 ad-hoc 签名成功；helper 非法参数返回 `INVALID_ARGUMENT`，宿主 TCC 未授权时 `screen` 返回 `TCC_DENIED`；`open -W` 启动 helper 并读取 status 的链路已验证。
- **边界**：本机未给 `Kaiming GUI Capture` 授予 Screen Recording，因此真实像素截图未验证，不能宣称托盘/菜单栏外观已可视化；ad-hoc helper 重新构建可能重置 TCC，需重新授权。系统 Chrome 仍不在 tester 沙箱内启动；网页继续用 `browser`，应用窗口优先 `capturePage`。工具只对 developer/tester 开放，未做独立 Review/Test。

### 2026-11-25 · 沙箱激活时的删除确认

- **问题**：P3-1 的 `auto|strict` 已在内核层把角色写边界固定，但 `deletion-gate` 仍对 `rm`/`rmdir`/`find -delete`/脚本删除逐次发起交互；最近 Task 的确认记录显示大量 Trust all 和数小时等待。更具体地，`q-4e8a5390`（`s-73e06eea` / `t-b601964eb02a`）是测试 Agent 用 heredoc 写 B-42 测试脚本，正文里的 `rmSync` 被当成正在执行，任务一度被 pending 交互冻结；用户随后在旧进程选择 Trust all，该交互已 resolved。
- **决定**：用户 2026-11-25 确认方案 A；接受工作区内 untracked 文件可能被普通删除的风险，不增加 Task 信任、项目开关或前端配置。`off`、高危 Git 清理、主管只读和 settler 保持原确认。
- **实现**：`deletion-gate` 在规则匹配前只剥离**写入型** heredoc 正文：`cat` 在 `<<` 前或后有输出重定向、`tee`、`git commit -F -`；`bash`/`sh`/`python3`/`node` 等执行型 heredoc 保留正文，`<<` 后接解释器管道时也不剥离。`git commit -F -` 的判定改用 `[ \t]` 字符类，不再误用正则字面量里的 `\\s`。删除规则增加 high-risk 标记（`git clean -f`、`git stash drop/clear`、`git branch -D`）；`sandboxActive` 仅在当前策略为 `workspace-write` 且启动探针 active 时跳过普通文件删除，其他路径保留原行为。`runner` 仅对设计/开发/测试传入该标志，`off`/chief/settler 不传。G1、P-05、AC-66、base/specialists 提示词同步。
- **证据**：`deletion-gate` 19/19（写入型 `cat >`/`cat << >`/`tee`/`git commit -F -` 不触发；执行型 `python3`/`node`/`bash` 及 `tee`/`cat` 管道给解释器仍触发；`bash <<EOF` 内的 `git clean -f` 在沙箱 active 下仍被门禁拦截；heredoc 后真实删除仍触发；普通删除在 active workspace-write 下不询问；`git clean -f`/stash/branch 负控制；无沙箱仍询问）；`deletion-gate-runtime` 5/5（既有 approve/reject/trust 管道未回归）；全量 73 文件 758/758；`tsc`；`check:prompts` 15/15；全量测试覆盖 runner 与 P3-1 沙箱。`q-4e8a5390` 的原始 heredoc 形状已由单测覆盖；该交互在旧进程已由用户选择 Trust all 解除。
- **边界**：旧进程已由用户选择 Trust all 解除等待；旧 PID 20482 已终止，曾启动 PID 60850 验证监听后按用户要求停止，当前没有 kaiming 进程，由用户自行重启；未在真实运行中的 B-42 tester 上重放；文本门禁不是完整 shell 解析器，复杂 heredoc/嵌套脚本仍可能漏判；未跟踪文件保护和项目级 opt-out 不在本次范围；本次未做独立 Review/Test。提示词内容变更需要重启后生效。

### 2026-11-25 · 并行、返工与合流验证边界

- **问题**：底层 `runAndWait`/`settleStep` 支持同一步多成员并行，但历史 663 个专业 Session / 479 个步骤中 develop/test 并行几乎为 0；`chief.md` 只写“可并行”，模型默认串行。B-42 还出现非阻塞问题拉起整轮返工、focused 跑全量套件、Tester 越位钻依赖源码。
- **决定**：Plan 的每一步显式写 `parallel`（成员 + 精确 `writeScope`）或 `serial`（共享文件/依赖原因）；同一步用一个 `task(op=dispatch)` 带多个成员；共享契约文件前置；并行写入停稳后由 developer 续跑组合 typecheck/build，主管不跑构建/测试；Tester 可并行独立入口并隔离端口/`$TMPDIR`，主管只核对报告并集和组合验收。B-44～B-47 按 `focused` 合并，不标 `visual`。
- **实现**：`chief.md` 增补并行决策、一次 dispatch、共享文件、合流构建归属和同类机械任务合并规则，以及非阻塞不返工边界；`reviewer.md` 增加 passed/failed 边界（只缺 Test 可执行的证据时列 `not_run`，不由只读 Reviewer 判 failed）；`tester.md` 增加复现即止损，不修生产代码/不钻依赖；`developer.md` 增加优先 `edit`/`write` 和可见 UI 必须跑一次真实入口。未新增状态、调度层或 OS 写锁。
- **证据**：`check:prompts` 15/15；全量 73 文件 758/758；`tsc` 通过；改动内容与 D-03/D-05 的职责边界一致。`writeScope` 仍然是告警而非写锁，并行安全依赖 Plan 的精确切分。
- **边界**：提示词缓存需重启工作台后生效；尚未用真实模型在 B-44～B-47 上验证“主动并行”，也未验证两个 Tester 的并发 Electron/浏览器环境；若实际仍越界，再考虑在 tool-guard 对 write/edit 做 writeScope 拦截。

### 2026-11-26 · 历史图片归档与 UI 自检边界

- **问题**：37 张历史截图约 7.79MB base64；每张约 957 tokens，但同一模型 7–8 图已需 43–74s、37 图需 184–205s，纯文本 168K/0 图仅约 3.6s；按 K=8 滑动窗口仍达不到目标，并会从中段改写前缀、反复击穿 Prefix Cache。压缩本身仍按 `thresholdPercent × contextWindow`，没有固定上限。
- **实现**：新增 `history-image-archive.ts`，以 Pi `context` 事件在每次 LLM 调用前归档 tool-result 图片：user 图片永不改写；只有位于最后一条成功 assistant 消息之后的当前工具批次保留，更早的 tool-result 图片替换为固定文本占位符；错误/中止的 assistant 不算成功回复。归档不修改 Pi JSONL、数据库或附件；占位符不含时间戳/计数/动态 ID，重复执行幂等。`runner` 为每个 Pi 实例安装该扩展。该扩展不改 compaction policy，也不处理 tool-set resume bug。
- **提示词/工具**：developer v10 限制 UI 冒烟为一条核心入口、最多 1–2 张截图、临时 HTTP 服务，禁止手写 CDP/Electron 框架；chief v14 增加内容页建 Plan 前的受众/主张/禁用术语对齐、方向成立直接进 Review、重载上下文另开 developer Session。`browser(open)` 拒绝 `file:` 时提示临时 loopback HTTP 服务。
- **证据**：`test/history-image-archive.test.ts` 10/10（当前批次保留、成功 assistant 消费后归档、并行工具结果、user 图片负向对照、错误/中止 assistant 不归档、幂等、前缀稳定、新工具批次不改旧前缀、无图/实际归档不原地修改、context handler 注册）；`test/browser-tool.test.ts` 7/7（`file:` 大小写拒绝提示）；全量 74 文件 768/768；`tsc` 通过；`check:prompts` 15/15。占位符固定且只影响尾部批次；测试断言 user 图片不被改写、无图/归档路径不修改输入、已归档重复处理无变化。独立 Review PASS（未发现阻断项；非阻断建议已处理大小写 file 提示、实际归档不变异、原始工具文本保留、新工具批次前缀稳定、error/aborted 不归档）。
- **边界**：当前生产进程仍运行旧代码；提示词按进程缓存，扩展只对新创建/重建的 Pi 实例生效，必须等工作台重启。真实延迟/缓存对比基准尚未在重启后的副本会话执行，不能宣称已达到 5–10s 或 98%+ 新命中率；待当前 `t-7adcab264a9c` 收口后执行。旧 user 图片保留会增加少量上下文，作为用户证据与缓存稳定性取舍。

### 2026-11-27 · 委派等待的模型阻断与停止响应

- **问题**：prepdex 项目把 `developer` 指向不可用模型后，`task(op=dispatch)` 的子成员输入保持 `queued`；`settleStep` 只看到 `queued`，主管等到 `waitTimeoutMs`，而不是得到 `MODEL_UNAVAILABLE`。用户在 16:08:30 停止主管后，主管输入仍是 `processing`，stop RPC 直到 16:13:34 子成员完成才 committed（约 5 分钟）；根因是轮询没有检查当前主管输入的 `stopRequestKey`。
- **实现**：`runner.settleStep` 轮询当前成员 input；对仍为 `queued` 的成员按 Task 的 role/project 解析有效配置并查询 `PiRuntimeFactory.isAvailable`，不可用时返回 `blocked` 且在该成员 `error` 写入 `MODEL_UNAVAILABLE`，不修改 queued 输入；每条轮询先检查当前主管 live input 的 `stopRequestKey`，命中立即返回 `stopped`。`DelegationReturn.outcome` 增加 `stopped`；不新增 Store schema，不把成员改成 failed/blocked 终态，配置修复后 worker 仍可继续。
- **证据**：`test/runtime.test.ts` 67/67 通过（新增 3 个用例：不可用成员模型立即 `t-blocked blocked` 且成员仍 queued；主管等待中 stop 在 2s 内返回 `t-stop stopped`、主管输入 stopped、成员仍 queued；可用 queued 成员返回 timeout 且无 `MODEL_UNAVAILABLE`）；`npm run typecheck` 通过。独立 Test 在反转两处源码的临时副本上观察对应用例分别以 5204ms > 2s、19811ms > 2s 失败，证明测试有区分力；独立 Review PASS，唯一非阻断的 outcome 断言缺口已补。验证档 `focused`，只运行 `test/runtime.test.ts`；未跑全量套件或 E2E。
- **边界**：当前运行中的 workbench 尚未重启，本修复只对重启后的代码生效；没有改变工作台 UI 对子会话 blocked 事件的呈现，主管当前回合通过 `task(op=dispatch)` 的结构化结果获得原因；超时后主管不再等待但未被唤醒的边界未在本任务扩展。

### 2026-11-27 · P3-2/P3-3 契约定版与单 Task 多待办准入

- **问题**：P3-2 草案把 Worktree 放进 `<dataDir>/worktrees`，与 P3-1 的私有路径冲突；同时缺少迁移、provisioning 恢复、backlog 一致性、setup 沙箱和 `branch_kept` 历史读取的定版；单 Task 多待办也缺少合并准入规则。
- **决定**：Worktree 独立根（`~/.kaiming-worktrees`，可覆盖，三禁校验）；`worktreeRoot`/`workspacePath`/`workspaceRelPath` 分离；v21→v22 legacy/provisioning 状态与项目级 in_place 索引；失败/崩溃两条清理路径；backlog 先提交后 hash；setup 走 workspace-write 沙箱并只白名单命名的 `KAIMING_*`；`branch_kept` 保留分支并用 `git show` + SHA-256 兜底。P3-3a 调度/配额为 `broad`，默认 4；P3-3b 重叠/文件视图为 `focused`。单 Task 多待办要求同一目标、同一 workKind、共同验收、相同验证档、正交写面。
- **证据**：本次只改文档与 `test/task-backlog.test.ts`；`task-backlog.test.ts` 7/7（新增 n=2 关联和“后一项 closed 拒绝、无 Task 行、可重试”负向控制）；`npm run typecheck` 通过；`npm run check:prompts` 15/15；独立 Review 先 NEEDS_FIX（显式隔离失败、取消 Worktree 回收、配额默认值），修复后 PASS；独立 Test 7/7，确认 focused 范围充分。
- **边界**：T1 当时未改 Schema；随后的 T2a 切片已加 v22 workspace 元数据，但 P3-2 的 Worktree 创建、索引和合流仍未实现，非 Git 第二个 write Task 与默认并发配额 4 仍需升级说明。旧程序不可回读 v22。

### 2026-11-27 · P3-2a 切片 1：Workspace 元数据与 Task cwd

- **问题**：P3-2 需要 Task 级工作目录，但当时只有 chief cwd；直接加 Worktree 而没有统一 cwd 会让 Plan 修订、交付核对和成员目录各写一处。
- **实现**：v21→v22 additive 加 `workspaceState`/`worktreeRoot`/`workspacePath`/`workspaceRelPath`/`branchName`/`baseCommit`；旧 Task 为 `legacy`，新 Task 为 `in_place`；`resolveTaskCwd` 对 legacy/in_place 取 chief cwd、active/provisioning 取 `workspacePath`（缺失明确失败）。`completion-git` 与 Task Plan 修订改用统一 cwd；Task 摘要暴露 workspace 字段。
- **证据**：定向 6 文件 **120/120**；全量 **74 文件 / 775 用例**；`npm run typecheck` 通过。独立 Review 首轮发现 Plan 修订仍写 chief 目录（P1），修复为同一 `planTarget` 复用于记引用和写字节后 PASS；独立 Test 120/120、全量 775，并指出缺路径分支无回归；已补 `WORKSPACE_BUSY` 断言与 6 个 legacy 列断言。
- **边界**：本切片没有 Worktree 创建/回收、项目级 in_place 唯一索引、provisioning 状态迁移或合流；当前运行中的 workbench 仍是旧进程。下一片是分配器 + Worktree 创建，不能把本记录视为 P3-2 完成。

### 2026-11-27 · P3-2a-2：Workspace 分配、Worktree 创建与诚实落地

- **问题**：第二个活动 write Task 仍与第一个共享主工作区；创建/完成路径没有隔离，也没有主分支前移或切换时的安全门禁。
- **实现**：v23 将旧 `in_place` 转 `legacy` 并加项目级 in_place 唯一索引；task 创建先尝试 in_place，冲突/显式 isolation 时建 `kaiming/<taskId>` Worktree（根默认 `~/.kaiming-worktrees`，可配置，三禁校验）；记录 baseBranch/baseCommit；provisioning 失败强制清理；`task(op=end)` 先检查全部 completion/design/commit 缺口，再按 baseBranch+HEAD+clean 决定 ff-only 或 branch_kept。
- **证据**：`test/worktree.test.ts` 10/10（创建、ff-only、主分支前移/脏/切换、Monorepo、根拒绝无副作用、显式 isolation 分配、provisioning 失败清理、task end 端到端 merged）；全量 **75 文件 / 785 用例**；`npm run typecheck` 通过。独立 Review 首轮 5 项 + relative root，修复后 PASS；独立 Test 9/9 时确认端到端落地，随后补 cleanup 用例。
- **边界**：setup hook、孤儿扫描、显式 workspace.remove、Plan/报告正式相对化、UI/P3-3 未做；Worktree 在 merged 后仍保留，清理需后续。当前 workbench 已停止，等待全部完成后重启。

### 2026-11-27 · P3-2b：Artifact 相对路径与 Worktree 回收

- **问题**：merged Worktree 删除后绝对 Plan/报告路径失效；branch_kept 需要分支兜底；崩溃的 provisioning 可能留下目录。
- **实现**：ArtifactRef 增加项目相对路径；`readArtifact` 按活动路径→主工作区→`git show` 分支读取并对 SHA-256 校验；merged `task end` 回收 Worktree/分支；启动扫描 provisioning，强制清理并取消 Task。
- **证据**：Worktree 测试 10/10（merged 后 Plan 从主工作区读取、Worktree 目录消失）；全量 75/785；typecheck 通过。
- **边界**：branch_kept 自动回收、显式 workspace.remove、setup hook、P3-3 并发/UI 未完成；当前 workbench 仍停止。

### 2026-11-27 · P3-3a：全局专业并发配额

- **问题**：worker 会启动所有 runnable 专业 Session，没有全局上限。
- **实现**：`countProcessingSpecialists` 统计 processing 且非 chief/investigator、无 pending interaction 的输入；InputRunner 在 claim 前非阻塞检查，超限返回 `throttled` 并保持 queued；服务端默认 4。
- **证据**：store 测试覆盖 chief/investigator 不计与结束时释放；step-wake e2e 3/3；全量 75/786；typecheck 通过。
- **边界**：等待用户恢复时的配额重新占用、跨任务重叠、文件视图/UI、setup 与 workspace.remove 未完成；workbench 仍停止。

### 2026-11-27 · P3-2b2：Setup 沙箱与按 Task 文件读取

- **问题**：Worktree 缺依赖，只读文件接口仍固定主工作区。
- **实现**：`executeSandboxedSync` + `.dev/worktree-setup.sh` 在 workspace-write 沙箱内执行，仅显式允许 `KAIMING_MAIN_WORKTREE`；setup 失败回收 provisioning。`project.files.list/read` 增加可选 `taskId`，校验项目归属后读取 `resolveTaskCwd`。
- **证据**：定向 worktree/server-read/task-tools 63/63；全量 75/786；typecheck 通过。
- **边界**：清理按钮交互与跨任务重叠雷达未完成。

### 2026-11-27 · P3-3b：workspace.remove 与工作树标识

- **实现**：新增 task.workspace.remove RPC（终态/归属/revision；merged 删分支，branch_kept 保留），Task 摘要与 TaskStrip 显示 branch/branch_kept。
- **证据**：全量 75/786；server/webapp typecheck 通过。
- **边界**：清理按钮已接入 TaskDrawer；FileViewer 已透传 taskId；waiting_user 恢复时的配额重新占用未完成。

- **补充**：Task 创建比较同项目其他活动写 Task 的 Plan「范围」，返回非阻断 overlap 警告；TaskStrip 显示 Worktree/branch_kept，TaskDrawer 提供清理按钮。服务端 75/786，webapp 146/146。

- **补充**：FileViewer 透传 taskId，项目文件列表/正文按活动 Worktree 读取；服务端 75/786，webapp 146/146。


### 2026-11-28 · v6 双壳前端与只读聚合

- **实现**：新增 `webapp/src/v6/`，在 `/v6` 独立挂载浅色工作台；经典 `/` 页面、组件和 CSS 保持。v6 覆盖顶栏项目页签、项目左栏、会话分组、Task 账本、项目待办/任务/模块、等你决定、文件、Git 工作区、设置；文件与工作区复用现有 `taskId`/`task.workspace.remove`。
- **只读接口**：`project.list` 增加 `runningSessions/pendingDecisions/worktreeCount/residualCount`；`session.list` 增加 `task` 摘要；`interaction.list` 增加 `chiefSessionId`；新增 `runtime.status` 与 `project.worktrees`。Git 命令固定参数、按需读取，不写工作树。
- **证据**：server 全量 75/788、webapp 21/146、server/webapp typecheck、build 通过；v6 browser 2/2、classic smoke 10/10。全量 browser 复跑 74/78；其中 Task strip、状态栏模型宽、报告 md-body 三条在 `v0.05` 基线 worktree（e46849f）同测复现，确认是既有问题而非 v6 回归；project 页 reload 单跑通过，属偶发。全量仍不能记为全绿。
- **边界**：v6 固定浅色（外观页给出说明）；“本会话完全信任”未实现；清理仍遵循 merged 删分支、branch_kept 保留分支；worktree 只读 non-Git 分支已测，真实 Git worktree 的 ahead/behind 仍需 fixture。
- **基线对照**：`/tmp/kaiming-baseline`（e46849f）运行上述三条失败用例，结果完全一致；因此它们是既有 classic 债务，不是 `/v6` 引入。
- **补充**：onboarding 的模型服务按钮打开真实 `ProviderForm`；项目页任务详情可打开报告，待办可改标题/正文并完成/放弃；v6 补齐会话分页、Task 分页、恢复检查与手动压缩。


### 2026-11-28 · v6 review rework

- **停止条件**：首轮独立 Review 失败（9 个阻塞项：待办关闭/重开、归档恢复、Worktree 列表截断、规格链接、清理文件明细、账本成员抽屉、dirty-main 收口预测、residualCount 语义）。已逐项修复。
- **复审**：第二轮发现 residualCount 与 session.rename 响应形状两处遗留；修复后第三轮独立 Review 通过，无新的阻塞项。
- **测试**：server 75/789、webapp 21/146、v6+smoke 13/13、typecheck/build 通过；新增真实 Git worktree + dirty main 用例。
- **边界**：非阻塞测试缺口（residualCount 直接等值断言、二次 rename 浏览器用例）已登记；classic 全量 74/78 的既有失败仍在 v0.05 复现。

### 2026-11-29 · v6 独立 UI 从零重写

**问题**：旧 v6 是 classic 组件/CSS 的覆盖层，只能“神似”设计稿；用户要求废弃旧 v6，按后端 API 与 `workbench-v6/` 原型重写，不再参考旧页面。

**实现**：删除 `webapp/src/v6` 旧实现，重建独立目录：专用 RPC/SSE 客户端与类型、路由与登录、浅色令牌与布局几何、顶栏/左栏/对话/Task 账本、等你决定、项目看板与任务、文件查看、Git 工作区与清理、Providers/Models/Usage/Appearance、首用引导。v6 不 import classic/old-v6 组件、hooks、状态或样式；classic 页面与既有用例不动。

**关键修正（独立 Review 驱动）**：
- 修复 Task 账本 `scopeCheck` 的空值与 `outOfScope` 字段错误。
- `confirm` 交互改为 `{confirmed:boolean}`；删除确认仍按服务端选项字符串。
- 问题卡键盘事件按输入控件让位，避免劫持 composer/输入框。
- 对话内通过 `invalidate`/terminal 帧实时刷新 `interaction.list`。
- 窄屏账本默认收起且可关闭；报告判定使用 `passed/failed/blocked`。
- shell 不再轮询 `project.worktrees`；工作区页按需刷新，清理后手动刷新。
- 清理弹框移除后端无法执行的“同时删除分支”假选项。
- 项目切换器在 320/390 视口内（390 实测 `x=12,width=358`）。
- 补齐 100 条以上历史“加载更早”。
- SSE 生命周期修正：stop 后不报 AbortError、stale prepare 不投递、干净 EOF 重连、显式 resync 不重复重连；resync 只识别精确 `event: resync`。

**验证**：
- `npm --prefix webapp run typecheck` / `build` 通过。
- `npm --prefix webapp test`：22 文件 / 148 用例通过，含 `v6-isolation.test.ts`；负向控制用临时 `../app/App` import 触发后恢复。
- `npx playwright test browser/v6.spec.ts browser/smoke.spec.ts`：13/13 通过。
- 手工截图 `.dev/work/v6-rebuild-20261129/shots/`：chat、inbox、board、tasks、files、workspace、providers、models、usage、appearance、390px；320/390/1440 无横向溢出。
- 独立 Review/Test 记录见 `.dev/work/v6-rebuild-20261129/{review,test}.md`；最终 Review 结论为 passed。

**边界**：v6 左栏会话行悬停的归档/清理、`session.recovery.inspect` 消费者与 i18n catalog 接入未实现，已在 [缺口登记](gap-register.md#v6-双壳2026-11-29-重写) 登记。设置外观提供深色/浅色/跟随，但 v6 深色布局仍以复用令牌为主，未逐页出稿。当前 workbench 已由静态构建托管新 UI；无需后端重启。

### 2026-11-30 · v6 完善波次：会话生命周期、流式与附件

**问题**：v6 重写后核心浏览可用，但会话管理不全、多问题卡可能并发误答、流式渲染只做终帧刷新、附件体验不完整。

**实现**：
- 左栏会话行接入 `session.rename`、`session.fork`、`session.archive`、`session.cleanup`；清理有二次确认；对话页接入 `session.recovery.inspect`。
- 多问题卡维护活动卡：键盘只作用于活动卡，其他卡可点击“处理”切换；输入控件与按钮内的 Enter 不触发全局作答。
- 新增纯函数 `stream-model.ts`：`message_start/update/end`、text/thinking/toolcall 增量、tool_call/tool_result upsert、终帧替换、重连快照清理；转录渲染覆盖文本、思考、工具、图片、文档、错误与流式光标。
- 新增 `transcript-content.ts`：解析全部 `kaiming-document` marker，输出文档卡片；compact 摘要不泄漏 marker。
- composer 支持选择、粘贴、拖入；上限 6；图片缩略图与文档卡片可移除；消息图片/文档走附件地址。
- 会话标题优先使用存储标题；chat header fork 后切到新会话；rail 嵌套动作按钮允许键盘激活。

**验证**：
- `npm --prefix webapp run typecheck` / `build` 通过。
- `npm --prefix webapp test`：24 文件 / 157 用例通过，新增 `v6-stream-model.test.ts`、`v6-transcript-content.test.ts`。
- `npx playwright test browser/v6.spec.ts browser/v6-completion.spec.ts browser/smoke.spec.ts`：16/16 通过，覆盖改名/归档/恢复/键盘清理、附件上限、慢速流式。
- 独立 Review 三轮：第一轮 4 项修复，第二轮发现 rail 键盘激活回归并修复，第三轮 passed。
- 独立 Review/Test 记录见 `.dev/work/v6-completion-20261129/{review,test}.md`。

**边界**：Worktree 原始字节路由、待办预填、i18n catalog、深色逐页设计按用户决定暂缓；stub 流式不证明真实模型性能；多消息输入在消息边界间仍复用临时 streaming 槽，终帧刷新会校正。

### 2026-11-30 · v6 chat 视觉细化

**问题**：用户指出 chat 页整体观感差，主要原因是工具调用/结果铺成大块 JSON、左栏缺少图标和层级、账本空态像空白面板、事件行没有转录节奏。

**实现**：
- 工具调用与结果默认折叠成一行；展开才显示参数/输出；加 `›` 展开提示。
- 思考块改为紧凑折叠行。
- 左栏菜单加图标，当前项加左侧强调线。
- Task 账本空态居中收窄；桌面端隐藏额外关闭按钮。
- 会话行悬停动作改为浮层，不再挤压标题。
- token 芯片限制宽度并裁切；窗口未知时显示“占用未知”，不渲染误导性 meter。
- 历史工具调用显示 idle，仅进行中显示 run。

**验证**：
- `npm --prefix webapp run typecheck` / `build` 通过。
- `npx playwright test browser/v6.spec.ts browser/smoke.spec.ts`：13/13 通过。
- 1440 截图见 `.dev/work/v6-chat-polish-20261130/chat-after.png`。
- 独立视觉 Review 通过；遗留的非阻塞项是连续 call/result 尚未合并成一条汇总行，属后续结构优化。

**边界**：仅改 chat 展示层；未改事件语义、后端接口或 classic 页面；连续工具行合并未做。

### 2026-11-30 · v6 chat 页整页重构波次

**问题**：用户指出 chat 页仍是骨架，不是完整产品：转录节奏碎、工具行堆 JSON、错误横幅过大、输入区缺少状态、Task 账本没有完成条件与报告语义。

**实现**：
- 工具 call/result 按 `toolCallId` 合并成一行；内联 `tool_use` 也按语义摘要，不直接铺 JSON；失败态与运行态可分辨。
- 助手正文与报告正文改走 v6 Markdown 渲染；标题、列表、表格、引用、代码块有样式；`<script>` 被转义。
- Markdown 代码块按语言语法高亮，使用 v6 自己的 highlight 注册表与作用域样式；未知语言保持纯文本。
- 转录流跟随尾部；离开底部出现“回到最新”胶囊，点击回底。
- 输入区支持运行中排队发送；排队消息可撤回；上传中禁用发送。
- 模型错误横幅分类为不可用 / 限流 / 一般失败 / 参数 / Task 忙；服务商原文折叠为单行摘要，可展开、可复制。
- Task 账本抽成独立组件；补齐完成条件（程序核对）、范围检查、下一步、阻断原因和报告类型。

**验证**：
- `npm --prefix webapp run typecheck` / `build` 通过。
- `npm --prefix webapp test`：27 文件 / 164 用例通过；新增 `v6-chat-tool-group.test.ts`、`v6-chat-tool-summary.test.ts`、`v6-chat-markdown.test.ts`。
- `npx playwright test browser/v6.spec.ts browser/v6-completion.spec.ts browser/smoke.spec.ts`：16/16 通过。
- 1440 截图见 `.dev/work/v6-full-rebuild-20261130/chat-after-20261130.png`；真实项目转录覆盖 markdown、工具行、错误横幅、Task 账本与 composer。

**边界**：图片/文档外链不拦截项目外路径；Worktree 字节路由、i18n catalog、深色逐页设计仍按用户决定暂缓。

### 2026-12-01 · v6 HTML 1:1 重建

**问题**：用户要求删除现有 `webapp/src/v6`，按 `workbench-v6/*.html` 1:1 重建；原型缺失的功能按原型语言补，原型与业务冲突时业务事实优先；核心功能不变，只允许扩只读查询。

**实现**：
- 删除旧 v6 及其旧测试；新建 `webapp/src/v6/**`，按 18 个 HTML 页面/状态重建外壳、对话、Inbox、项目、文件、工作区、项目切换、设置和引导。
- 对话：用户气泡、聚合工具活动、Task/dispatch 事件、问题卡、流式/错误/连接/恢复横幅、Task 账本（Plan/报告/完成条件/范围）、附件与 composer。
- 外壳：项目左栏 248px、三栏全高、设置页设置栏 264px、`?project=`/`?session=` 与深链 `path/line/task` 参数保留；每个项目记住上次会话。
- 项目/文件/工作区/设置/引导均为真实 RPC；清理对话框不再承诺丢弃脏文件，脏/未知状态下禁用确认。
- 后端只读：`readBacklog` 增加按 `(mtimeMs,size)` 失效的解析缓存，并在缓存命中时重新校验 specRefs 存在性；缓存失效与创建 spec 文件均有测试。

**验证**：
- `npx tsc --noEmit`（webapp）：通过。
- `npm --prefix webapp test -- --run`：23 文件 / 152 用例通过。
- `npm --prefix webapp run build`：通过。
- `npx playwright test browser/v6-html.spec.ts browser/smoke.spec.ts`：19/19 通过（v6 9 项：18 路由/390 溢出/流式/首用/问题卡/会话改名归档恢复/附件/设置与 Provider 弹框/模型失败；smoke 10 项）。
- `npx vitest run test/backlog-store.test.ts`：25/25 通过。
- 全量服务端测试：74/75 文件通过；`test/git-commit-gate.test.ts` 在并行负载下 2 个 5s 超时，单文件重跑 30/30 通过（环境负载导致的超时，不是本改动路径）。
- 独立 Review：两轮；第一轮 4 个 P1 + 8 个非阻断项，修复后第二轮 `passed`；清理文案小改动另获 `passed`。独立 Test 报告见 `.dev/work/v6-html-rebuild-20261130/test.md`。

**边界**：v6 仍在 `/v6`，classic 留在 `/`，本轮不做默认切换/退役；v6 v1 文案按原型保留中文，`i18n/catalog.ts` 统一迁移与语言/密度切换后续；Worktree 媒体/下载受字节路由无 `taskId` 限制；`project.worktrees` 残留行仍报告 `dirtyFiles: 0`；恢复检查在 idle 时读取；自动化未覆盖待办抽屉保存/冲突、清理对话框、项目切换浮层和排队/停止。

### 2026-12-01 · Chat 流体验修正

**问题**：v6 对话流虽然按原型完成，但思考是整块卡片、间距随内容类型忽紧忽松；运行中没有整轮动态指示；右侧 Task 账本有内容，但转录里看不到当前 Task/阶段/成员；Task 结束后右侧没有明确终态；任务条、工具/事件行与账本副标题过长。

**实现**：
- 思考改为一行：live `思考中` + 末 50 字预览；完成 `思考 · N 字`；默认折叠、展开虚线正文；删除旧 `.thinking-row` 卡片。
- 新增整轮 `v6-chief-working`：processing 三圆点、stopping 静止、queued 静态等待；`prefers-reduced-motion` 关闭动画。
- 新增 `v6-task-strip`：header 下方常驻 active/waiting/pausing/paused/cancelling Task 的阶段轨、真实进度、耗时、状态、暂停/继续；pausing 显示暂停中，cancelling 或 `controlBusy='cancel'` 显示取消中且不提供暂停/继续；终态隐藏。
- `flowMembersOf` 把 latest verdict 代入 `flowOf`；`currentStepIndex` 以 `task.phase` 为当前（pending question 时也是 review，不是第一个 develop）；状态词与控件在 pausing/cancelling/waiting 下一致。
- Task 条/成员行 class 改为 `v6-phase`/`v6-prog`/`v6-member-*`，classic `.phases/.prog/.note` 不再命中；reduced-motion 选择器与正常规则同 specificity，浏览器实测 animation-name 为 none。
- `task(op=control|end|adopt|recover|continue)` 进入 Task 业务事件行（`Task 结束 · 已完成`、`Task 控制 · 取消` 等），`task(op=get)` 仍不是事件。
- 新增 `v6-task-live`：转录末尾显示 active 当前步骤成员；terminal 变 `v6-task-ended` 摘要卡并保留右侧账本记录；Task 完成后不再从 `currentTaskId` 清空 detail，刷新时用历史最后 Task 事件恢复。
- 账本目标 2 行截断；header 增加耗时；终态显示 `Task 已结束 · 账本保留为记录`、隐藏暂停/取消；最终审核/测试条件取最后一个 verdict。
- `SessionStream.onOpen` + `useSession.streamReady`：Composer 只在 SSE 真正打开后启用，避免首轮 Task invalidate 在订阅建立前丢失。
- 转录节奏固定 10px / assistant 内块 8px；工具/Task 事件改安静单行；运行行才加 run tint。

**验证**：
- `npx tsc --noEmit -p webapp/tsconfig.json`：通过。
- `npm --prefix webapp test -- --run`：24 文件 / 161 用例通过。
- `npm --prefix webapp run build`：通过。
- `npx playwright test browser/v6-html.spec.ts --reporter=line`：11/11 通过；新增 live Task、terminal Task、390 overflow 检查，原 9 项回归。
- 负向控制：空闲 WorkingLine 不渲染；终态 TaskStrip 不渲染；历史失败 review/test + 最终通过时终态摘要必须显示通过；`task(op=get)` 不算 Task 事件且 `lastTaskId` 返回 null；pending question 的 current 仍由 `task.phase` 决定；pausing/cancelling 的状态词与控件一致；`Task 结束`/`Task 控制` 不是通用工具活动。
- 独立 Review：`ChatUXReview` 首轮 `needs_fix`（5 个 blocker：verdict 未进 flow、current 取首未完成、pausing/cancelling 控件、reduced-motion specificity、classic CSS 泄漏）；修复后复审 `passed`，cancel-in-flight 增量复审 `passed`。独立 Test：`ChatUXTest` 首轮 `needs_fix`（cancel 在途仍可暂停），修复后四命令全通过并 `passed`。报告见 `.dev/work/chat-stream-ux-20261201/{review,test}.md`。
- 视觉证据：`test-results/.../v6-chat-live.png`、`v6-chat-terminal.png`、`v6-chat-live-390.png`；真实项目 `prepdex` 的 `思考 · N 字` 单行列表与终态账本现场截图已核对。
**边界**：v6 仍在 `/v6`；390px 只验证无横向滚动溢出，项目左栏仍固定 248px，移动端重排是后续独立工作；未改服务端 Task 生命周期、报告判定或 SSE 协议；独立 Review/Test 的结论与证据见 `.dev/work/chat-stream-ux-20261201/`。


### 2026-12-01 · v6 导航与成员会话

**问题**：会话行点击只改 state、不导航；左栏只有「对话」有 active 样式，项目 tab/其他菜单没有明显选中或键盘焦点；v6 没有老版 MemberDrawer 的成员会话查看入口。

**实现**：
- `ProjectRail.openSession` 同时 `selectSession` 并导航 `/v6`；运行中/其他/归档/新建/分支共用；当前会话 `.ss.on` + `aria-current=true`。
- 左栏全部菜单 `.ri.on` + `aria-current=page`；项目 tab `.project-tab.on` + run 底边；Git 工作区 footer `.on`；全局 `:focus-visible` 2px run 外框。
- 新 `MemberChat`：独立订阅成员 session，复用 `TranscriptView`，`WorkingLine subject=member`，只读、无 composer；TaskLive/账本成员行可点击，切换会话自动关闭。

**验证**：
- `npx tsc --noEmit -p webapp/tsconfig.json`、`npm --prefix webapp test -- --run`（24/161）、`npm --prefix webapp run build` 通过。
- `npx playwright test browser/v6-html.spec.ts`：12/12 通过（新增项目页点击会话回对话、菜单 active/aria-current、键盘 focus-visible、成员抽屉打开/内容/关闭；原 11 项回归）。
- 截图：`.dev/work/v6-nav-member-chat-20261201/navigation-active.png`、`member-chat.png`。
- 独立 Review：`NavMemberReview` 最终 `passed`（P2 实时成员耗时、P3 chat→chat 断言与 archived aria-current 已修复并复核）。独立 Test：`NavMemberTest` 最终四命令全通过、`passed`；负向控制覆盖文件/工作区页会话跳转、键盘焦点、只读成员抽屉与报告按钮命中。

**边界**：成员抽屉只读；390 仍只验证无横向溢出；未改服务端 session/stream/Task 协议。独立 Review/Test 证据见 `.dev/work/v6-nav-member-chat-20261201/`。

### 2026-12-01 · v6 其他页面与 backlog 读路径

**问题**：真实项目 `prepdex` 的 `backlog.list` 从 5.7s 才返回；`freshSpecWarnings` 与 `parseBacklog` 对每条 `规格` 调用 `resolveRef`，后者为计算 Git blob 版本对每个引用同步启动 3 次 `git`。同步子进程阻塞 Node 事件循环，连带同批 `project.list`/`session.stream.prepare`/静态资源延迟或中断，页面刷新出现 6–24s 空档。项目页加载期间把未读取的统计显示为 0，并在无直接 Task 时重复空句；等你决定页空态与页脚重复说明。

**实现**：
- `refs.refExists`：只做引用解析、项目内路径、普通文件与可读性判断，不读全文、不启动 Git。
- `backlog-store` 的解析期与缓存期规格警告都改用 `refExists`；缺失文案与写路径语义不变。
- 项目页统计在 backlog 加载完成前显示 `…`；直接工作区无直接 Task 时隐藏；任务页签改为“N 进行中 · 共 M”。
- 等你决定页空态只保留“这个项目目前没有待答问题。”，页脚说明保留一次。

**验证**：
- 隔离端口 4183 + 复制数据目录运行新代码：`backlog.list` 冷读 **18ms**、热读 **5ms**（旧代码同数据 **5678ms**）；`project.list` 109ms。
- 同一隔离实例页面实测：项目/文件/等你决定/工作区页 `goto+700ms` 均在 0.79–0.92s；API 最大 165ms。旧实例刷新时 `backlog.list` 同批约 6160ms，文件页一次刷新 24.6s。
- 独立 Test 复核（`PagesPerfTest`）：同一真实 backlog 在新进程冷读旧代码 **6087.3ms**、新代码 **7.9ms**；最大事件循环间隔旧 **12996.7ms**、新 **11.3ms**。用 1200ms RPC 延迟捕获项目页加载态时，五个统计均显示 `…`，从未显示 0。
- `npx vitest run test/backlog-store.test.ts test/refs.test.ts test/backlog-rpc.test.ts test/server-read.test.ts`：4 文件 / 74 用例通过；新增“假 git”负向控制。旧提交 `864d88a` 上运行同一测试得到 2 failed：`existsSync(marker)` 为 true（逐引用启动了 git），且 `refExists` 不存在；新代码上 marker 不存在、`refExists` 测试通过。
- `npm --prefix webapp test -- --run`：24 / 161 通过；`npx tsc --noEmit` 通过；`npm --prefix webapp run build` 通过。
- 浏览器复核：项目页加载显示 `… 想法 … 设计中…`，完成后 `36 就绪`；“任务 1 进行中 · 共 9”；无直接 Task 时不再出现“直接工作”空块；等你决定页只出现一次完整空态句。

**独立复核**：`PagesPerfReview` 两轮均 `passed`；第二轮确认任务读取失败时不再残留“正在读取 Task…”，backlog 读取失败时不再显示“还没有待办”空句。`PagesPerfTest` 最终 `passed`：类型检查/24 文件 161 用例/构建通过；实际阻断 `task.list` 与 `backlog.list` 的错误态均有错误横幅、无假加载/假空态。报告见 `.dev/work/v6-pages-perf-20261201/{review,test}.md`。

**边界**：未重启用户正在使用的 4173 进程；上述后端数字来自隔离 4183 + 数据副本。4173 采用新代码需要重启工作台。

### 2026-12-01 · v6 设置入口与会话行视觉修正

**问题**：顶栏设置入口把 `gear` 画成“圆 + 八条放射线”，视觉上像太阳；248px 项目左栏内 `t-b...` task id 在连字符处换行，状态与分支被挤到下一行；设置页根节点带 `row`，其 `align-items:center` 覆盖 `stg-shell` 的 `stretch`，整页垂直居中，左栏仍被基础 `.rail` 的 248px 覆盖。

**实现**：`Icon.tsx` 的 `gear` 改为 8 齿齿轮轮廓 + 内圆；`ProjectRail.tsx` 的元数据行强制单行，task id 限宽 72px 并省略，状态可收缩，分支限宽 76px，两者 `title` 保留全文；`SettingsPage.tsx` 去掉根节点的 `row`，`settings.css` 由 `.stg-shell` 自己声明 `display:flex`、`gap:8px`、`align-items:stretch`，并用 `.stg-shell .stg-rail` 的更高特异性固定 264px；移动端同层级恢复横排、100% 宽并隐藏 head/note。

**验证**：`npx tsc --noEmit`、`npm --prefix webapp run typecheck`、`npm --prefix webapp run build` 通过。1440 设置页 rail 264px、shell 从 y=48 铺满 852px；390 设置页 rail 高约 51px、tabs 横排、无横向溢出；会话元数据保持一行，task id 显示为 `t-b7341f…`。独立 `V6VisualReview` 结论 `passed`，无阻塞项。

**边界**：390px 顶栏品牌/运行状态换行与设置页“回到项目”只剩箭头是既有问题，不在本次范围；未改路由、请求、状态或设置读写。

### 2026-12-01 · v6 设置页分段控件与用量双栏

**问题**：分段选择器的按钮同时带 `btn sm` 与 `stg-seg-btn`，后加载的全局 `.btn` 覆盖了无边框规则，每个选项都有独立边框和圆角；用量页容器带 `row`，全局 `align-items:center` 覆盖 `flex-start`，按角色卡片比按模型卡片低约 99px，间距也只有 8px；设置左栏直接显示两个环境变量名，没有说明含义。

**实现**：11 个分段按钮去掉 `btn sm`，`.stg-seg-btn` 补齐 26px 高、无边框/圆角、8px 横向内边距（与原型 `.btn.sm` 一致）；用量容器去掉 `row`，自身声明 `display:flex; gap:16px; align-items:flex-start`，面板用 `flex:1 1 0` + `width:0` 等宽；左栏标题改为“启动时的环境变量，界面只读”，把“沙箱/专业名额”改为“沙箱模式/专业并发上限”，环境变量名单独成行并补作用说明与重启提示。

**验证**：`npx tsc --noEmit`、`npm --prefix webapp run typecheck`、`npm --prefix webapp run build` 通过。1440 外观页按钮 `border=0`、组高 28px/按钮 26px；用量两卡 `x=304/864`、`w=544`、`y=262.375`，间距 16px；390 用量页两卡纵向堆叠为 `w=358`，`body.scrollWidth=390`；两个环境变量名完整显示（`scrollWidth=clientWidth`）。截图见 `.dev/work/v6-settings-polish-20261201/`。

**边界**：普通 `.btn`（Providers 表单等）的边框不变；未改用量统计口径、路由、RPC 或设置读写。独立 `V6PolishReview` 两轮均 `passed`，第二轮确认 26px/8px 按钮指标与环境变量说明；报告见 `.dev/work/v6-settings-polish-20261201/review.md`。

### 2026-12-01 · v6 进展自动跟随与大屏宽度

**问题**：右侧 Task 账本的进展列表只有 390px 可视高度，而内容 521px；当前阶段推进到测试/结算时不会自动滚入视野。宽屏下各页面宽度策略不一致：对话固定 816px 外层、项目/工作区/文件占满剩余宽度、设置栏左对齐。

**实现**：进展页签以 `currentStepIndex` 的当前阶段/轮次为锚点，在打开账本、切换 Task、阶段变化、从 Plan/报告切回时滚动自身容器到中间；成员耗时/工具/流更新不触发；手动滚动暂停跟随并显示“回到当前”，点击恢复；完成条件保持展开。`≥1600px` 对话外框 920px、正文 824px、composer 800px；项目/待办/任务/工作区最大 1440px 居中；文件 1600px 居中；设置 pane 居中、Usage 1280px；左栏与账本不变。

**验证**：`npx tsc --noEmit`、`npm --prefix webapp run typecheck`、`npm --prefix webapp run build` 通过；webapp 24 文件 / 161 用例通过。1568 账本打开/切回进展定位到 `scrollTop=192`；手动滚到 0 出现“回到当前”，点击回到 192；1920 与 2560 的项目/工作区 1440、文件 1600、Usage 1280，对话 920/824/800，所有实测 `body.scrollWidth == viewport`。截图见 `.dev/work/v6-ledger-follow-widths-20261201/`。

**独立复核**：`FollowWidthReview` `passed`，无阻塞项；唯一 non-blocking 是 dev StrictMode 下首次 effect 的 rAF 被取消导致首次打开不滚动，生产构建不受影响。`FollowWidthTest` `passed`：1568/1599/1600/1920/2560 宽度、初始/手动/切回/重开/Task 切换均实测；负向控制以 1568 期望 920 正确失败。报告见 `.dev/work/v6-ledger-follow-widths-20261201/{review,test}.md`。

**边界**：真实 Task 在实现前已结束，阶段变化瞬间未能现场观察；初始打开、Tab 切回、手动暂停/恢复已实测，阶段变化由 `activeKey`/effect 依赖与代码审查确认。未跑服务端全量套件，无 RPC/字段/权限变化。

### 2026-12-01 · v6 Git 工作区入口视觉修正

**问题**：左栏底部 Git 工作区入口是普通 `<a>`，只有 `.row` 类，浏览器默认下划线；也没有原型中的独立卡片底与外框。

**实现**：`.rail-footer a` 加 `text-decoration:none`、`margin:0 2px`、`padding:8px 10px`、6px 圆角、`--sf` 底和 1px `--ln` 外框；顶部间距 8→10px；分支符号 13px→12px、使用 `--fg`。点击、路由、宽度不变。

**验证**：`npx tsc --noEmit`、`npm --prefix webapp run typecheck`、`npm --prefix webapp run build` 通过。1568 实测入口 `x=10 y=813 w=227 h≈56`，`textDecoration=none`，padding `8px 10px`，背景白、外框 1px；390 `body.scrollWidth=390`。截图 `.dev/work/v6-workspace-entry-20261201/rail-footer-1568.png`。独立 `FooterReview` `passed`，无阻塞项；报告见 `.dev/work/v6-workspace-entry-20261201/review.md`。

### 2026-12-01 · v6 聊天文件链接打开文件页

**问题**：聊天、Plan、报告正文里的宿主绝对路径（例如 `/Users/.../AGENTS.md:24`）没有在点击时解析，浏览器把它当当前站点路由，得到 `http://127.0.0.1:4173/Users/...` 404；`FilesPage` 只在自身 Markdown 里解析，且不识别末尾行号。

**实现**：新增 v6 `files/link-target.ts`（宿主绝对路径、`file://`、相对路径、外链、锚点、项目外路径；末尾 `:24` → `line:24`，`:0` 不伪造行号；项目根回退保留 `.`，`file://localhost/...` 走 URL pathname）与 `files/file-links.ts`（项目路径导航 `/v6/files?path=…&line=…`，项目外 toast，外链新标签）。`Markdown` 增加可选 `onLink`，接入聊天正文、成员会话、Task Plan/报告、项目页报告；`FilesPage` 改用同一解析器并把行号交给源码定位。

**验证**：`npm --prefix kaiming/webapp test -- v6-link-target.test.ts v6-transcript.test.ts v6-chat-live.test.tsx v6-isolation.test.ts`：4 文件 / 22 用例通过；typecheck、build 通过。4173 现有 prepdex 会话点击「一级规则」后地址为 `/v6/files?project=p-58ad582e022a&path=AGENTS.md&line=24`，源码第 24 行为 `## 一级约束：指定原型必须沿用`，浏览器未请求 `/Users/...`。独立 `LinksTest` `passed`，负向控制（临时副本移除 `splitLine`）按预期失败；报告见 `.dev/work/v6-chat-file-links-20261201/test.md`，截图 `test-click.png`。独立 `LinksReview` `passed`，无阻塞；F1（项目根 `''`）与 F2（`file://localhost` 误判相对）已在最终代码修复并覆盖，报告见同目录 `review.md`。

### 2026-12-01 · v6 项目切换、添加目录浏览与手动压缩

**问题**：切换项目弹框用 `window.open` 新标签页；添加项目只有路径输入、没有 `fs.browse` 浏览；ChatScreen 的上下文 chip 只显示占用，手动压缩入口丢失。把切换改到当前页后又暴露 App 的 URL/状态竞态：`workspace.openProject` 先写入新项目、`navigate` 后完成，query effect 在中间看到旧 URL 而反向打开旧项目。

**实现**：`ProjectSwitcher` 项目行改用 App `openProject` 并关闭弹框；`openProject` 先设 `opening.current`、先推 URL，再打开目录，失败恢复旧 URL。添加表单加“浏览…”，复用 `fs.browse` 的当前路径/上一级/子目录/使用此目录；添加仍走 `project.open`。ChatScreen 恢复“压缩”按钮，`context.live=false`、processing/stopping 或压缩中禁用并显示原因；点击调用既有 `session.compact`，`compactOutcome` 统一六种结果文案；`tokenShort` 抽到 `chat/compact.ts`。

**验证**：typecheck、build 通过；`v6-compact.test.ts`、`v6-chat-live.test.tsx`、`v6-transcript.test.ts`、`v6-isolation.test.ts` 共 17 用例通过。4173 实测切换 aijuese 后当前标签页 URL 为 `?project=p-bf1ebe130ae4`、rail 为 aijuese，targetId 未变、未新增 tab；切回 prepdex 正常。浏览从 `/Users/huyaohua` 进入 `.agents`、上一级返回、使用此目录回填 `/Users/huyaohua`，取消后项目仍为 4 条，没有创建项目；无效路径显示“读取目录失败：…”。prepdex 运行中会话 chip 为 `172k / 1.0M · 17%`，压缩按钮 disabled，title 为“会话正在运行，停止后才能压缩”；无实例时为“本进程没有这个会话实例，不能压缩”。未点击压缩以避免真实摘要模型调用。独立 `ShellRegressTest` `passed`，负向控制（临时副本改坏 `nothing` 文案）真实失败；最终树再次验证正常切换/浏览仍通过；报告见 `.dev/work/v6-shell-regressions-20261201/test.md`，截图 `test-browse.png`、`test-compact.png`。独立 `ShellRegressReview` `passed`；F1（失败切换恢复完整旧 URL 并使用 replace）和 F3（浏览错误文案前缀）已修，F2（独立 Test 负向控制）已由 test.md 覆盖；报告见同目录 `review.md`。

**后续**：2026-12-02 起，上述独立“压缩”按钮改为旧页面的上下文档位面板，见下一条。

### 2026-12-02 · v6 手动压缩面板对齐旧页面

**问题**：v6 把压缩做成 chip 旁独立按钮；旧页面 `app/ContextMeter.tsx` 是上下文读数本身可点开面板，运行中仍能看占用，但“立即压缩”禁用并说明原因。v6 的独立按钮无法在运行中打开面板，且结果状态/自动压缩展示不完整。

**实现**：新增 `src/v6/chat/ContextMeter.tsx`：读数 chip（模型、占用条、已用/窗口/百分比、`▾`）打开面板，显示已用/窗口/占比/自动压缩、估算说明和“立即压缩”；禁用集合为 `!context.live || processing/stopping || compacting || busy`，六种结果沿用 `compactOutcome`。面板使用 `v6-ctx-pop` 命名空间避免 classic `.ctx-pop` 的全局 `bottom` 规则把高度拉满。ChatScreen 删除独立按钮/局部 busy/旧 TokenChip，改传 `activity`、`compacting`、`session.compact`；`key={sessionId}` 清空切换会话后的旧面板和结果。服务端 `session.compact` 未改。

**验证**：typecheck、build 通过；4 个定向文件 / 17 用例通过。4173 live idle prepdex 会话（`257k / 1.0M · 25.7%`）点击读数打开面板（340×209，非全高），显示已用/窗口/占比/自动压缩/立即压缩；用 fetch 拦截 `session.compact` 返回 `compacted 257k→100k`，点击后显示“已压缩：257k → 100k”，请求未走真实服务端，未触发摘要。切到无实例会话：面板可打开，按钮 disabled，原因“本进程没有这个会话实例，不能压缩”；切回 prepdex 后旧结果/面板消失。运行中条件沿用旧页面；当前浏览器没有可制造的运行中会话，条件由代码核对。独立 `CompactionTest` `passed`（负向控制真实失败）；独立 `CompactionReview` `passed`，无阻塞。未阻塞问题：面板/禁用/切会话尚无自动化组件覆盖，`aria-label` 未包含可见读数，面板 top 与 header 基准略有偏差；记录为后续细节。报告见 `.dev/work/v6-compaction-parity-20261202/`，截图 `test-panel.png`。

### 2026-12-02 · v6 chat 文本左边缘对齐

**问题**：用户截图显示同一主管回复中，段落/标题从消息左边缘开始，而顶层 Markdown 列表文字额外缩进 22px，整段 chat 流左边缘不一致。

**实现**：`src/v6/styles.css` 对 `.msg-body` 顶层列表（直接子列表及 `.msg-body > div > ul/ol`）取消 22px `padding-left`，列表文字与段落/标题同起点；列表标记保留在左侧 gutter。嵌套列表仍由 `.msg-body ul/ol` 的 22px 缩进，层级不丢失。成员抽屉只有 20px gutter，顶层列表恢复 22px 缩进，避免高位数字标记被 `overflow:auto` 裁切。未改 Markdown 渲染、字体、行宽或行为。

**验证**：typecheck、build 通过。1365px 实测同一消息的 `p`、`h2`、顶层 `ul/ol`、`li` 内容框均为 `x=304`；长 bullet 换行保持同一边缘。900px 下仍为 `x=304`，标记未裁切。实际 Markdown 嵌套列表顶层 `li x=450.5`、嵌套 `li x=472.5`，保留 22px 层级。成员抽屉合成结构顶层 `ol` 计算为 `22px`、`li` 从内容框内开始，标记不越界。截图 `alignment-1365.png`、`alignment-900.png`。390px 仍受既有未完成移动端外壳影响，不在本次改动范围。独立 `AlignmentReview` `passed`；首轮指出成员抽屉数字标记会被 20px gutter 裁切，已用抽屉内 22px 缩进修正并复核。

### 2026-12-02 · v6 大屏对话加宽与顶栏最近项目页签

**问题**：用户指出大屏下对话正文最宽 720/824px 偏窄，1920 下 composer（800）比正文窄；顶栏只有当前 + 运行/待决定项目，最近用过但空闲的项目不出现在并排切换入口。

**实现**：`.transcript-inner` 基础最大 936px（左右 48 后正文 840），`≥1600px` 1056px（正文 960）；`.composer-inner` 基础 840、`≥1600px` 960，与正文同宽同边缘；`.msg-body` 去掉自身 720px 上限。`TopBar.tsx` 新增 `pickProjectTabs`：当前第一，运行/待决定优先，剩余按 `lastActivityAt` 补最近，最多 3 个；标签改为“项目”；`.project-tab` 最大 180px、名称省略。新增 `test/v6-project-tabs.test.ts`。

**验证**：定向单测 3 passed；`npm test` 全量 27 文件 / 173 用例通过；typecheck、build 通过。1365/1568/1920 实测正文与 composer 同 x 同宽（1365 x=304 w=641；1568 x=306 w=840；1920 x=422 w=960），无横向滚动；1287 顶栏 3 页签 + “其他 1 个项目”，760/900/1100 也无滚动。`prepdex ↔ aisuangua` 往返保持各项目原会话和 URL。独立 `WideLayoutTest` `passed`：负向控制将 composer 压回 720px 后对齐检查真实失败，移除注入后恢复。独立 `WideLayoutReview` `passed`；非阻塞项仅为 `lastActivityAt:null` 回退、非法时间戳和组件级 `otherCount` 无单独用例，行为已由浏览器核对。截图 `layout-1287.png`、`layout-1568.png`、`layout-1920.png`。

### 2026-12-02 · 并行启动独立主管会话

**问题**：主管看不到同项目其他未结束 Task 的 scope，且算完可并行目标后仍要人工开第二、第三个会话；项目页“实施”只把文字塞回输入框。

**实现**：chief `task` 增加只读 `list`；新增原生 `session(op=spawn)`：浏览器 chief、无未结束 Task、1–2 个就绪未认领 backlog；预检后 `ctx.ui.confirm` 展示完整批次，确认后复检，再由 `Store.spawnChiefSessions` 在单个 SQLite 事务中创建独立 chief Session、首条 `kind:'user'` 输入和批次回执。取消不写回执；同请求重放同一批；失败全回滚。提交后向当前 chief 发布 session invalidate 并唤醒 worker，当前 Session 不建 Task、不等待。`assertWorktreeBase` 在目标 ≥2 或已有 open write Task 时预检 Git/HEAD/分支；一期不自动合流，后续 `branch_kept` 手工。产品 C-07/AC-67、G1/G2、P3-2/P3-3 与提示词 v15 同步。

**验证**：独立 Test 记录 `npm --prefix kaiming test` 77 文件 / 806 用例通过，定向 5 文件 66/66；typecheck、check:prompts 15/15、build 通过。一次并行负载复跑出现既有 `git-commit-gate` 的 5s 超时，该文件单跑 30/30，属测试负载问题，不计为本次行为通过。`test/session-spawn.test.ts` 覆盖取消、超限、MCP、忙会话、无 UI、非 Git 双目标、closed/claimed/not-ready/design producer、确认后竞态、第二目标写入回滚、稳定幂等/冲突、首条输入建 Task、task list；`test/session-spawn-entry.test.ts` 用真实 workbench + stub 模型确认交互、提交后会话与 `invalidate{entity:'session'}`。临时 `/v6` 实测（未碰生产数据）：登录、发送、确认卡、点击确认后左栏即时出现新会话，当前会话仍为“还没有 Task”，未刷新；独立 Test 另用两目标 Git/stub 路径观察 1→3、两输入执行。提示词 v15 文本与语言检查通过，真实模型排期行为未验证。独立 Review/Test 均 PASS，报告见 `.dev/work/parallel-chief-launch-20261202/{review,test}.md`。

**边界**：真实浏览器覆盖单目标非 Git 与独立 Test 的两目标 stub 路径；两路真实合流未执行。确认到事务之间的 backlog 抢占窗口由首次 `task(op=create)` 的现有 claim 报错处理，无预占表。P3-3 `waiting_user` 恢复配额边界仍登记。

### 2026-12-02 · v6 默认入口、稳定项目标签与多语言

**问题**：v6 的顶栏项目标签按当前/运行/最近活动重排，点击项目后标签会跳到最前，用户看到“飘来飘去”；根地址仍挂 classic；v6 文案全是硬编码中文， Appearance 语言/密度按钮只读。

**实现**：`main.tsx` 将 `/` 默认挂载 v6，classic 保留 `/classic` 及旧业务路由；classic router 在 `/classic` 下保留前缀，reload 不会被规范回 `/`。`TopBar` 删除活动排序，项目标签改为稳定用户集合（最多 4）；`+` 打开切换器并追加，`−` 收起一个非当前标签（不删除项目/会话/数据），切换只改高亮与 `aria-current`，不改变宽度/位置。新增 `webapp/src/v6/i18n/`：浏览器语言检测、`localStorage['kaiming.locale']`、`<html lang>`、模块化 en/zh-CN catalog、`{name}` 插值、`checkCatalog`/`diffCatalogs`；Appearance 语言按钮启用并即时切换；v6 shell、登录、聊天、项目/Inbox/文件/工作区、设置/欢迎全部用户可见文案迁移；技术事实不翻译。共享阶段/状态/角色/成员标签改为显式 `Translate`。

**验证**：`npm --prefix webapp run typecheck`、`build` 通过；webapp `30 文件 / 189 用例` 通过。`browser/v6-html.spec.ts` 14/14，包含 `/` 默认 v6、两项目标签 bounding box 不变、`+/-`、`−` 后的 count/移除/恢复、reload 后标签不塌缩、英文 shell + 项目页断言；classic `smoke/project/project-per-tab` 16/16 通过 `/classic` 入口、旧业务路由与 reload。全量浏览器 90 跑为 85/90：2 个失败是 classic 文件画布仍断言旧根 URL，改为 `/classic` 后单跑 2/2；3 个失败是已登记的 classic 既有债务（task-strip、status-bar model width、report md-body，见 `.dev/work/v6-ui-refactor-20261128/test.md`），不归因本次。全量服务端 `77 文件` 为 76/77，仅 `test/git-commit-gate.test.ts` 在并行负载下 2 个 5s 超时，单跑 30/30；`test/web-i18n-keys.test.ts` 4/4（含 v6 catalog key/placeholder 对齐）；`test/v6-i18n.test.ts` 覆盖浏览器语言检测、无效存储、抛异常的 localStorage。`App` 初始化取前 4 + 当前项目，active effect 等初始化完成后再追加，reload 不塌缩为单标签。
独立 Test `PASS`：`webapp` typecheck、30 文件 / 189 用例、build、`browser/v6-html.spec.ts` 14/14、classic smoke/project 14/14、`test/web-i18n-keys.test.ts` 4/4；独立浏览器/catalog harness 56/56，覆盖 reload 保留首四+当前、第五项目 cap、失败打开不改标签、`−` 非当前移除与恢复、en-US/zh-CN 默认与持久化、blocked localStorage、技术事实不翻译、320/390 无横向溢出、删除/额外 key 负向控制。独立 Review 最终 `PASS`：reload 竞态已修复，前轮 P1/P2 全部关闭；剩余仅 P3 未阻断（少量 count=1 英文语法、project.list 失败时的标签降级、未提交 320 英文断言、合成 catalog 负向控制）。报告见 `.dev/work/v6-nav-default-i18n-20261202/{test,review}.md`。

**边界**：`− 项目` 只收起顶栏标签，不是删除项目；项目标签集合不落服务端；classic 仍保留兼容入口，不删除 classic 代码。密度仍只有舒适档，未在本轮扩展。

### 2026-12-02 · P1-lite pstack 方法论吸收

**问题**：developer 提示词已有 TDD 与“非投机改动”，但缺少 Bug/Refactor/Perf 的任务形态纪律和连续失败止损；reviewer 没有显式的“先做减法”视角；chief 对 broad/模糊输入的重述约束不够直接；settler 没有记录已确认取舍的固定位置。用户确认吸收 pstack 的这些软方法论，但明确不需要跨厂商盲审、Slash 命令、外部 Todo/TSV、Swarm 或 `modelOverride`。

**实现**：`prompts/developer.md` 增 `Task-shape rules`（失败入口复现、重构前特征测试、性能先基线、同一假设两次失败即停）；`prompts/reviewer.md` 增 `Subtract before adding`（单调用者包装层、不可达路径、重复契约/状态、只复述代码的注释/脚手架；仅接口或实质维护风险阻塞，风格不阻塞）；`prompts/chief.md` 增 broad/模糊请求的一段式问题/边界/不做项重述，简单请求不增加仪式；`prompts/settler.md` 增条件式 1～3 行取舍记录，无记录则省略、不得虚构。`install.md` / `install.en.md` 同步 4.4 角色模型搭配建议，建议 reviewer 与 developer 使用不同模型但不要求跨 provider。`gap-register.md` 增 P2-3 待办：Host 独占 `.git` 合流、集成分支/Worktree、冲突 abort、组合树重新独立 Review/Test、回滚与项目级锁；不授予 developer `.git` 写权限，不让 settler 充当合流角色。

**验证**：`npm --prefix kaiming run check:prompts` 15/15 通过（9 份注入正文——base、specialists 与 7 个角色——英文，装配顺序、边界可解析、40 个链接目标可解析）。本 Task 为 document，无代码验证档；未运行全量测试、浏览器 E2E 或真实模型。提示词按进程缓存，运行中的工作台需重启后才使用新正文。

**边界**：`check:prompts` 是静态契约门禁，不证明模型实际遵守新规则；P2-3 只是待办，不代表合流能力已实现；Settings 同模型提示未做，若要做应另开 focused 代码 Task。

### 2026-12-02 · v6 项目标签轻量化

**问题**：顶栏全局 `+ 项目 / − 项目` 占据空间，`−` 只收非当前标签且语义不直观；用户要求改为每个标签自己的移除入口，并在项目切换器里用 `+` 加入导航。

**实现**：`TopBar` 删除全局按钮，每个标签为主按钮 + 独立 `×`（`data-close-project-id`），最后一个标签的关闭按钮禁用；`App` 关闭当前标签时先打开右侧邻居（否则左侧），打开成功后才移除旧标签，失败保留；非当前标签立即移除。`ProjectSwitcher` 每行拆为主按钮 + 未加入项目的 `+`，`+` 只追加导航、不切换页面，弹层保持打开；满 4 个时 `+` 禁用并显示上限提示。标签集合写入 `localStorage['kaiming.projectTabs']`，初始化按已知项目过滤、截断 4 个并加入当前项目；storage 不可用时回退。`shell.ts` 删除旧全局 key，补齐中英关闭/加入/上限文案。

**验证**：webapp typecheck、build 通过；定向 `v6-project-tabs` 7、`app-router` 4、`v6-i18n` 5，共 16 通过；`test/web-i18n-keys.test.ts` 4/4；`browser/v6-html.spec.ts` 14/14（含关闭非当前后立即 reload 仍不恢复、切换器 `+` 加入、关闭当前切右邻居、最后一个禁用）。

**独立验证**：独立 Test `PASS`（Chromium 探针额外覆盖 remove 持久化、5 项目 cap、未知 id 过滤；负向控制：最后标签不可移除、非 tab id no-op、满 4 不追加）；独立 Review `PASS`。报告见 `.dev/work/v6-project-tab-ux-20261202/{test,review}.md`。

**边界**：标签集合是 profile 级 `localStorage`，多窗口无 `storage` 事件同步（last write wins）；启动时不在 `project.list` 的已存 id 会被剪除并立即写回；关闭当前标签的打开失败保留旧标签、左侧回退与满额 UI 未全部在真实浏览器覆盖；移除不是删除项目/会话/数据，集合不写服务端。

### 2026-12-03 · active worktree 成员的独立 Review 文件读取

**问题**：active worktree Task 的 Reviewer 会话 cwd 已是 Task worktree，但文件边界 guard 仍以主项目 `realPath` 为根，`read`/`grep`/`find`/`ls` 把 worktree 路径判为“outside the project”；Reviewer 无 bash，无法读取交付代码，Review 只能 blocked。

**实现**：`InputRunner` 在安装文件 guard 时读取会话关联的 Task；非 Chief、`workspaceState=active` 且 `workspacePath` 非空时，以该 worktree 作为文件边界根；Chief、legacy/in-place Task 保持主项目根。根只来自 Task 行，私有目录、符号链接、`..` 和 worktree 外路径仍按原规则拒绝。`agents-and-tools.md` 同步该边界。

**验证**：新增 runtime 回归：active worktree Reviewer 读取只存在于 worktree 的 `PrepBridge.sol` 成功，随后读取 worktree 外文件仍返回 `outside the project` 且不泄露内容；定向 `tool-guard` + `runtime` **83/83**，全量 **77 文件 / 807 用例**通过，`git-commit-gate` 单独重跑 **30/30**（初次并行负载下两个 5s 超时）；webapp typecheck 通过。`npm --prefix kaiming run typecheck` 仍有 12 个既有 Web UI/i18n 测试诊断，未改动这些文件，runner 无诊断。

**独立 Review**：`WorktreeBoundaryReview` **PASS**，未发现补丁引入的缺陷；确认所有可派发专业角色走同一 guard 安装点，Chief/legacy/in-place 与私有目录、符号链接、worktree 外拒绝保持；唯一非阻断备注是 `provisioning` 状态未来与 `resolveTaskCwd` 的潜在分歧，以及负向测试临时文件已改为独立临时目录清理。

**边界**：修复需重启工作台才生效；当前进程已启动的 Reviewer 仍用旧 guard。未修改用户项目或 worktree；现有 Task 的 Review 输入重启后继续即可。

### 2026-12-03 · active worktree 范围核对与缓存绑定

**问题**：`task(op=update)`、`task(op=get)` 和派发信封的 Scope 行仍用 Chief 的 `context.cwd`，在 active worktree Task 中读取主项目 git 状态；`SessionRegistry.bindingHash` 也未包含文件边界根，workspace 状态变化后可能复用旧 guard。

**实现**：三处 `scopeCheckFor` 改为 `store.resolveTaskCwd(task)`；`LogicalSessionSpec` 增加 `fileBoundaryRoot` 并纳入 bindingHash；runner 注册实例时传入该根。成员文件根负向测试增加主项目根读取，确认仍被拒绝。

**验证**：`git-commit-gate` 的 active worktree 用例验证 get/update 只看到 worktree 的 `src/out.ts`，不把主项目脏文件计入；`registry` 验证 root 变化重建实例；`runtime` 验证 worktree 外和主项目根都返回 `outside the project`。定向 3 文件 **100/100**，全量 **77 文件 / 808 用例**通过；webapp typecheck 通过，全量 typecheck 仍有既有 12 个 Web UI/i18n 测试诊断。

**边界**：`inspect` 的 worktree 观察和 `rebindProject` 的 store 层防御不在本轮；前者有 Chief bash 兜底，后者 RPC 已由 `projectRebindGaps` 拒绝未结束 Task 与未停稳输入。

### 2026-12-04 · 会话历史尾部读取与工作集上界

**问题**：`session.stream.prepare` 的 idle 路径和 `session.messages.list` 每次全量读取并解析整个 JSONL；长会话打开 230–286ms，且浏览器 `older` 直接 prepend 没有上限，用户连续加载更早消息会让状态和 DOM 无界增长。

**实现**：历史完整解析按文件身份缓存（path、agentDir、dev、ino、size、mtimeNs；8 个文件/64MB LRU）；新增 `readPiHistoryTail`，idle prepare 从尾部按 256KB 反向读取、最多 8MB，只有第一条保留消息被 marker 覆盖且尾部可解析时才采用，否则回退完整读取。`session.messages.list` 仍保持完整 boundary/correlation/problems 语义。聊天状态两套 shell 统一最多 1000 条：live 保留最新尾部，older 只在剩余空间加载，满后 `hasEarlier=false` 且不再请求。

**验证**：新增 history cache/tail 8 例、长 idle prepare 1 例、slot 工作集 5 例。定向 **23/23**（history+stream）与 **37/37**（slot）；全量 Kaiming **78 文件 / 817 用例**，全量 Webapp **31 文件 / 195 用例**，webapp typecheck 通过；`npm --prefix kaiming run typecheck` 仍有既有 12 个 Web UI/i18n 测试诊断，未改相关文件。

**边界**：本轮不删除、截断或迁移 Pi JSONL；`session.cleanup` 仍只删 SQLite 行，磁盘保留策略是后续独立工作。idle 尾部读取对扫描窗口外的旧畸形行只报告尾部问题，遇到尾部畸形会回退完整读取。

### 2026-12-04 · Git 元数据写入与交付排除（A1）

**问题**：成员原生 `write`/`edit` 只受项目边界约束，能写工作区内 `.git` 或 linked worktree 的 `.git` 指针文件；同时交付快照只在目录分支跳过 `.git`，linked worktree 的文件型 `.git` 被计入 `deliveryState.paths`。

**实现**：`tool-guard.ts` 对 write/edit 的解析后路径按 `sep` 切段，任一段大小写不敏感等于 `.git` 即拒绝；read/ls/find/grep 不变，不解析 `gitdir:`。`deliverable.ts` 改为按名称集合跳过 `.git`、`node_modules`、`.dev`，目录和文件同规则，`isWalkedProjectFile` 复用同一规则。

**验证**：定向 `tool-guard` + `deliverable` + `worktree` **43/43**；独立 Test 隔离全量 **78 文件 / 821 用例通过**，`tsc --noEmit` 仍为既有 12 条 Web UI/i18n 诊断，改动文件 0 条。真实 linked worktree 的 `.git` 确认为文件；基线 `eb7e9ef` 源码负向对照中，旧行为把 `.GIT/config`、linked `.git` 收入路径且四种 `.git` 写入放行，新增断言在旧代码上失败。开发全量首跑曾出现 `git-commit-gate` submodule 用例 5s 并行负载超时，单独 31/31 且独立重跑全量通过。

**独立 Review/Test**：Review **passed**（无 P0–P2；确认 `.git` 大小写、符号链接、嵌套/linked 文件、`.gitignore`/`.github` 正负向）；独立 Test **passed**（报告 `.dev/work/worktree-guard-a1-20261204/test-independent.md`）。

**边界**：只收紧原生 write/edit；bash 的 `.git` 约束仍由 OS 沙箱负责，A2 的合流/清理/启动对账不在本轮。大小写不敏感系统会把 `.GIT` 等名称一并排除，接受。

### 2026-12-04 · Worktree 生命周期完整性（A2a/A2b/A3）

**问题**：`landWorktree` 未使用 `worktreeRoot` 校验、无仓库锁、宿主 merge 会执行项目 hooks；合流后 DB 失败没有恢复状态；清理失败被静默吞掉，已合入但保留的分支无法再删；Task 终态只释放 chief，成员会话仍挂在已回收 Worktree；Plan/报告未提交不阻塞完成。

**实现**：v24 增加 `landedCommit` 与 `landing` 状态；进入 landing 前记录 branch tip、校验 worktree HEAD/clean/目标分支/主仓 base，按 repoRoot 锁，宿主 Git 操作用空 `core.hooksPath`；恢复先判祖先，merged/branch_kept 均 paused、不自动 completed；二次 end 按有效最终状态收口并清理。`.dev` 项目 Plan/报告纳入 commit gate 且过滤 ignored。清理支持真实 dirty、缺失分支收口、已合并分支用 ancestry 证明后 `-d`/`-D` 安全删除、prune/空父目录、removed 分支二次清理；启动对账 landing/active 缺失/空孤儿/死进程 tempRoot。`endTask` 释放全部成员绑定，成员 cwd 缺失报 `WORKSPACE_GONE`，rebind 拒绝残留。

**验证**：定向 7 文件 **148/148**；全量 Kaiming **79 文件 / 829 用例**，Webapp **31 文件 / 195 用例**，webapp typecheck 通过；`tsc --noEmit` 仍为既有 12 条 Web UI/i18n 诊断，改动文件 0 条。独立 Test 探针覆盖默认 branch_kept end、merged 恢复二次 end、错误 HEAD/dirty/moved branch、`.dev` 未提交/ignored、分支清理、WORKSPACE_GONE 与 rebind；独立 Review 最终 **passed**（无 P0–P2）。第二轮 Review 补丁后再次独立验证：merged 清理失败保持 merged、branch_kept 返回并保留 `landingDetail`/`blockReason`、目录缺失且分支未合入拒绝假成功；定向 5 文件 115/115、全量 829/829。

**边界与遗留**：仓库内仍缺一条完整 `task(op=end)` 的 branch_kept/merged 恢复端到端回归，现有独立探针与 reconcile/store 分段测试为证据（non-blocking）。P3：极端情况下 baseBranch 为 null 的 branch_kept 分支清理会保留并返回 busy；未真实浏览器驱动 WorkspacePage 清理按钮；未在 Linux bwrap 复跑。这一点不影响本轮合流安全与收口。

### 2026-12-05 · question select/input message 透传与可读展示

**问题**：`question` 的 select/input 把模型填入的方案说明 `message` 在 `ctx.ui` 适配层丢弃，`interactions.message` 历史全为 NULL；Chat 卡片只显示标题和选项，Inbox 之外没有可读的事后记录。confirm 正常，是因为它走第二参数。

**实现**：`question-tool.ts` 把 select/input 的 `message` 放进 Pi 原样转发的第三参数 opts；`createUiAdapter` 读取非空 message 写入 `bridge.ask`，confirm 保持第二参数；不改 Pi SDK/schema。Chat 卡片与 Inbox 普通 question 共用 `QuestionMessage`（现有 Markdown，40vh 滚动；Inbox 删除确认保留 raw pre-wrap），Chat 的 question tool activity 增加可读详情（message/options/结果）。键盘处理跳过 INPUT/TEXTAREA/BUTTON/A/SELECT；input 卡片 Escape 走 `onLater`；Chat 卡片与历史详情接入 `openChatLink`。`base.md` 要求 select/input message 自包含，`chief.md` 要求方案决策先写主对话比较/推荐再发精简 message。

**验证**：聚焦档。真实 stub 模型 + RPC 的 `test/server-interaction.test.ts` **12/12**（旧实现上 select/input message 断言 2 条红）；webapp 3 文件 **13/13**；webapp typecheck、构建通过；真实 Chromium `browser/question-message.spec.ts` **2/2**（Chat 卡片/Inbox/回答后工具详情；input Escape 恢复；question 链接进入文件页；60 行探针确认 288px=40vh 且 scrollHeight>clientHeight，链接 Enter 不提交）；`check:prompts` **15/15**。独立 Test 通过，负向控制用错误期望 message 在目标字段失败，并用真实持久化行证明非恒真。`npm run typecheck` 仍为既有 12 条 Web UI/i18n 诊断，改动文件 0 条。

**独立 Review/Test**：Review 四轮 **passed**（P3 链接 Enter、input Escape 与 question onLink 已修并复审）；独立 Test **passed**（报告 `.dev/work/question-message-a-20261205/test-independent.md`）。

**边界**：旧 `interactions.message = NULL` 不回填；旧 Pi tool call args 仍可在原工具记录查看。成员跨会话 resolved interaction 未新增 Chief 主频道独立历史入口；Inbox 普通 question 的链接仍按浏览器默认行为（Chat 卡片与历史详情已接入 `openChatLink`；成员来源问题的 worktree 相对路径按主 checkout 打开）。未跑全量套件（focused）；未在 Linux/其他浏览器复跑；prompt 只验证文本/结构，不证明模型运行时一定遵循。Prompt 按进程缓存，生效前需 build 并重启工作台。

### 2026-12-05 · V6 chat 流式自动跟底

**问题**：V6 的跟随 effect 只依赖 `rows.length`/pending/busy；流式文本在同一 row 内增高时依赖不变，内容增长不触发 scroll，视图停在旧位置。用户上滚 1–39px 时还会出现 `follow=false` 但 `atBottom=true`、没有“回到最新”按钮的死状态。

**实现**：`ChatScreen.tsx` 用同步 `followTailRef` 记录尾部意图；`useLayoutEffect` 在 rows/pending/busy 提交后绘制前滚底；ResizeObserver 观察 transcript 容器与 `transcript-inner`，覆盖流式文本、Markdown/图片异步布局和 composer/question 面板尺寸变化。用户上滚（含 1–39px）立即释放并显示 `scroll-latest`，`atBottom = atTail && followTailRef`；点击或提交新输入同步回尾；切换 project/session 重置跟随并回到新会话尾部。classic 不变。

**验证**：聚焦档。新增真实 V6 Chromium `browser/v6-scroll-follow.spec.ts` **1/1**；旧代码上同一采样出现大量增长帧尾部距离（432、454…1193），修复后 58 个增长帧 0 违规 / max gap 0；24px 轻上滚后内容继续增长而 scrollTop 不动、`scroll-latest` 可见，点击后 gap 回 0。相关 webapp **3 文件 / 13 用例**；webapp typecheck、构建通过。独立 Test 通过，负向控制用错误 gap 期望在目标值失败。Review 首轮 P2（轻上滚无回尾按钮）已修并复审通过。

**边界**：只修 V6，classic 继续用 `createAutoscroll`；未跑全量套件；未在 Linux/Firefox/WebKit 或后台标签节流下复跑；session/project 切换、异步图片/Markdown/panel resize 仅静态核对；ResizeObserver 依赖现代 Chromium。

### 2026-12-05 · 沙箱共享缓存与 tempRoot 生命周期

**问题**：`cacheRoots()` 漏掉 `~/.gradle`/`~/.m2` 等工具链目录，`BASE_ENV` 漏掉缓存变量，导致 prepdex/aibuss 会话把缓存复制到每会话 tempRoot；同时活进程内的 `s-*`/`t-*` 没有回收，服务长期运行后磁盘只增不减；OpenJDK 的 `java.io.tmpdir` 不认 `$TMPDIR`，C1 需在 prepdex 项目侧收口。

**实现**：`createSandboxRuntime` 建 `${XDG_CACHE_HOME:-~/.cache}/kaiming-toolchains`（`KAIMING_TOOLCHAIN_CACHE_DIR` 可覆盖），只给 `workspace-write`/`workspace-write-git`；注入 Go/npm/pnpm/Playwright/Gradle 4 组；宿主 `KAIMING_SANDBOX_WRITABLE_ROOTS`/`KAIMING_SANDBOX_EXTRA_ENV`，privatePaths 后置优先，secret 硬拒绝。新增 `temp-cleanup.ts`：Task 终态、session delete/archive(true) 精确 dispose+删除；30 分钟 TTL 取 session 与 inputs（Task 合并成员 session）最新 `updatedAt`，跳过 processing/queued；执行前重建 tempDir。`store.getSession` 返回 `updatedAt`。

**验证**：`test/os-sandbox.test.ts` **14/14**（真实内核：extra root 内 private 文件仍拒绝、删除 tempDir 后自动重建、角色缓存范围、环境 secret 硬拒绝、缺失 cacheRoot 位于 dataDir 内拒绝）；`test/temp-cleanup.test.ts` **5/5**；`test/server-write.test.ts` **32/32**；全量 `npm test` **80 files / 839 tests passed**（开发机；独立 Test 在 load 38–56 下复跑出现无关 git 超时，隔离重跑 32/32）；源码 typecheck 无新增错误（webapp i18n 既有诊断未计入）。独立 Test **passed**：真实 `sandbox-exec` 下 6 个错误预期（private 可读、cancel 后目录存活、旧 session 时间清理、cacheRoot 应接受、secret 应透传、tempDir 应缺失）均失败，`KAIMING_SANDBOX_EXTRA_ENV` secret 拒绝与 `KAIMING_SANDBOX_WRITABLE_ROOTS`/worktree setup 合并经真实 child 通过，真实 SQLite TTL 通过；报告 `.dev/work/sandbox-cache-lifecycle-20261205/test-independent.md`。未在 Linux bwrap 复跑；prepdex C1 未在本仓库修改，prepdex 当前有 active Task `t-7f492bec977e`。

### 2026-12-06 · V6 切换运行中会话的滚动钳制

**问题**：切到带长历史和等待问题的运行中会话时，切换装入更短快照/内容变短，浏览器把 `scrollTop` 钳制到新的最大值（常为 0），旧 `onScroll` 仅按 `top < lastScrollTop` 判定用户上滚，释放 `followTailRef`；`scroll-latest` 随后作为滚动内容增加高度，画面停在离尾部 40px 并显示回尾按钮，即“切换后抖动几秒再停”。

**实现**：`ChatScreen.tsx` 的 `onScroll` 同时计算 `gap` 与 `atEnd = gap < 1`。只有“方向向上且仍未到尾部”才释放跟随；落在尾部的 clamp 保持跟随；向下进入 `<40px` 近尾部时恢复跟随。`atTail = gap < 40` 仍负责 1–39px 轻上滚时显示 `scroll-latest`。新增 `browser/v6-scroll-switch.spec.ts`：两会话各 80 行长历史，目标会话停在 `question`；从点击前开始逐帧采样，问题面板可见后 2s 内每帧断言 gap≤1 且无回尾按钮；再上滚 120px 验证按钮出现、点击回尾。

**验证**：聚焦档。真实 Chromium 两条 spec **2/2 passed**；强化 switch spec `--repeat-each=3` **3/3 passed**，4/4 次修复态采样 0 帧 pill/gap>1；旧条件 bundle 同一断言 **120 帧 / 60 pill 帧，首坏帧第 1 帧**稳定红灯，当前 bundle 0 坏帧。V6 单测 **2 files / 12 tests passed**；webapp typecheck、构建通过。独立 Review 两轮 **passed**（非阻塞项已修：钳制机制注释、向下恢复跟随、采样窗口前移、清理 catch）；独立 Test 两轮 **passed**（`test-independent.md`，含旧 bundle 证伪）。真实本机运行中会话采样修复前 724 帧中 717 帧 pill、修复后最终 gap=0。

**边界**：只修 V6，classic 不变；未跑全量套件；project 切换、钳制落点 gap>0、面板关闭、缩放/分数 `scrollTop`、1px 上滚未实测；`gap < 1` 是整数浏览器坐标判据。前端构建产物已刷新，浏览器需重新加载；无需重启服务进程。

### 2026-12-06 · V6 移动端兼容层

**实现**：新增 `useIsMobile(820)` / `useMobileViewport`、`MobileNav`；`App` 在 ≤820px 隐藏左侧 rail、显示底部五项导航（对话/等你决定/项目/文件/Git 工作区）与全屏会话抽屉（复用 `ProjectRail`，触屏常显改名/分叉/归档/清理）。Chat 移动端全屏账本/成员会话，Task 条只留 Task 号、当前阶段、状态、暂停，完整阶段在账本；Composer 16px，代码/表格横向滚动；壳高度用 `--km-vh` 跟随 `visualViewport`。Git 工作区 ≤820px 表格变卡片，操作下移；清理/合并弹窗为可滚动底部 sheet。设置页不从移动导航进入，`/v6/settings/*` 深链保留。桌面 >820px 不变。

**验证**：`webapp typecheck`、`npm run build` 通过；`webapp` 单测 **32 files / 196 tests passed**；新增 `browser/v6-mobile.spec.ts` **2/2 passed**（390×844：底栏、无 rail/设置入口、无横向溢出、Composer 在底栏上方、会话抽屉焦点/Escape/改名 Escape/32px 操作、账本全屏且高度有界、文件页 header/body 不重叠、流式回复、工作区 main 卡、设置深链、Task 条当前阶段）；既有 `v6-html` + `v6-scroll-follow` + `v6-scroll-switch` **16/16 passed**。独立 Review 首轮 needs_fix（移动账本未限高、移动 `.hd` 压坏 Files header），修复后复审 **pass**；独立 Test 首轮 **passed**，修复后复跑通过。负向控制：1440 桌面 rail 可见/移动底栏不存在，390 反向；820/821 边界正确。

**边界**：未在真实 iOS Safari/Android 真机执行，键盘适配基于 `visualViewport` 与 Chromium 触摸视口；浏览器验收项目非 Git，只验证 main 卡与布局，真实 worktree/residual 卡片未驱动；成员全屏聊天未在脚本 Task 中打开；根 `kaiming` typecheck 仍有既有 12 条诊断（webapp catalog 模块扩展名与 `test/web-i18n-keys` 索引签名），非本轮引入。

### 2026-12-08 · V6 会话 rail 活跃状态自动刷新

**问题**：`session.list` 的 `activity` 来自 queued/processing/stopping 输入计数，但 v6 rail 只在收到 `invalidate{entity:'session'}` 时重读。`session.input.submit` 只发 `input` invalidate，终态 `{type:'input'}` 也不发 session invalidate，`claimNextInput` 的 queued→processing 更没有任何通知；结果输入已让会话变为活跃（或已结束）时，左侧 rail 仍停在旧分组/旧 wait 图标，只有刷新页面才更新。

**实现**：`session.input.submit` 在 `input` invalidate 后补发同 session 的 `session` invalidate；`InputRunner` 新增可选 `onInputClaimed`，在 `claimNextInput` 成功后调用，`main.ts` 据此补发 claim 的 `session` invalidate；`stopResult` 在 `input` invalidate 后补发 session invalidate；`publishInputSettled` 在终态 `input` frame 后补发 session invalidate。客户端沿用既有 `useSession` → `workspace.refreshSessions()`，不新增轮询或启发式。`session-spawn-entry` 的既有断言改为按 spawned session id 匹配，避免新 submit 通知掩盖 spawn 通知被删。`runtime-contract.md` R2 记录 accept/claim/stop/terminal 四类可见变化。

**验证**：定向 `server-write` + `workbench-entry` + `session-spawn-entry` **3 文件 / 39 用例通过**（4 次复跑全绿）；真实 Chromium `browser/v6-rail-activity.spec.ts` **1/1 通过**（同一文档内 `运行中 · 0` + `其他会话 · 1` → 输入 → `运行中 · 1` → 终态回到 `运行中 · 0`，无 reload；真实 slow_text 回复约 6s）。负向控制：删 submit / queued stop / claim / terminal 任一发布点，对应 Vitest 断言分别失败；删 spawn 通知时带 id 的新断言失败；claim 删除后浏览器 spec 仍绿，因为 queued 已属于 live 分组，claim 的用户可见效果仅 wait→run 图标，已记录为非阻塞覆盖缺口。根 `npx tsc --noEmit` 仍为既有 12 条 `test/web-i18n-keys` / i18n catalog 诊断，改动文件 0 条。

**独立 Review/Test**：Review 两轮 **passed**（P2 spawn 断言掩盖已用 spawned id 修复；P3 claim 未通知已用 `onInputClaimed` 修复）；独立 Test **passed**（报告 `.dev/work/session-rail-activity-20260812/test.md`）。

**边界**：通知只发给被操作 session 的流；rail 只订阅当前打开 session，因此“另一个会话自己变为活跃”仍不会实时刷新当前 tab（本次工单是当前会话提交后的状态）。live stop 会发 stopResult 与 terminal 两次 session notice，已 settled stop 也会发一次；均为幂等重读。成员 session 的 claim/terminal 通知无 rail 订阅者。`session.recovery.resolve` 仍未补 session notice（不改变 activity）。browser spec 依赖已 build 的 `web-static`，未在 Linux/其他浏览器复跑；未跑全量套件（focused）。

### 2026-12-09 · Telegram Bridge 一期（C-08 / AC-68）

**实现**：新增独立 `kaiming/src/bridge/**` 进程，不打开 SQLite、不改 Server/Store/auth/RPC/schema。使用 `auth.login` cookie + CSRF 轮询 `project.list`（分页）与 `interaction.list`，以 `interaction.respond` + 持久化 `expectedRevision` 回答；写请求 `requestId` 固定为 `bridge-answer:<interactionId>:<revision>`。Telegram 适配支持 `getUpdates`（`offset = updateId + 1`）、confirm/select 按钮、input Reply、白名单私聊、消息编辑、旧按钮映射、429 `retry_after`、可选 `undici` 代理。状态文件 0700/0600、原子写、损坏隔离，启动写权限探针；单实例锁带新鲜度保护。`npm --prefix kaiming run bridge` 为入口。

**验证**：`test/bridge-{state,runner,rpc,telegram,e2e}.test.ts` **5 文件 / 26 用例通过**；`npm --prefix kaiming run typecheck` 的 bridge/test-bridge 诊断 **0**，既有 12 条无关诊断未动。独立 Test **passed**：真实 workbench + 假 Telegram/本地 HTTP，13 项负向控制通过（非白名单、VERSION_CONFLICT/INTERACTION_STALE/REQUEST_CONFLICT、重复 update、corrupt state、单项目 poll 失败隔离、稳定 requestId、slash input reply、私聊过滤、429 卡片回退）；真实 `node src/bridge/main.ts` strip-only smoke 通过（ready、offset+1、SIGTERM 释放锁）。独立 Review 两轮 **passed**，最后仅余非阻塞的收尾编辑 429 记录重试范围。

**边界**：真实 Telegram Bot 人工门禁、真实代理与长跑 soak 未执行；一期 `answeredBy` 仍为 `local`，浏览器与 Telegram 审计不可区分；卡片仅私聊，`TG_CHAT_ID` 必须是白名单正数。未跑全量套件（focused）。

### 2026-12-17 · 导航文件体积警告（INDEX / PROJECT）

**问题**：`.dev/INDEX.md` 与 `.dev/PROJECT.md` 被每个新会话默认读取，但写入侧缺少体积反馈，容易把实现细节、文案和逐迁移历史累积成第二份规格/流水账；现有 K-02/K-06 只有文字约束，没有可观测提醒。

**实现**：新增 `kaiming/src/runtime/knowledge-budget.ts`，按 Task 当前 cwd/worktree 的 `.dev/INDEX.md`（8 KiB 软 / 16 KiB 硬）与 `.dev/PROJECT.md`（12 KiB 软 / 24 KiB 硬）做 `statSync` 字节检查；缺失、不可读或非文件路径不告警。`task(op=get)` 与 `task(op=end)` 的缺项、成功和 catch 路径可返回 `warnings`；`task(op=dispatch)` 仅对 designer/settler 信封追加同一提醒。警告不进入 `gaps`、不拒绝 `end`、不改变 Review/Test 绑定，也不自动改写文件。同步更新 base/chief/designer/settler 提示词与项目知识/工具契约。

**验证**：聚焦档。`test/knowledge-budget.test.ts`、`test/task-tools.test.ts`、`test/delegation.test.ts` **3 文件 / 62 用例通过**；覆盖双文件软/硬阈值、精确软阈值、缺失/目录负向控制、`end` 成功仍返回警告且无 `gaps`、超硬阈值仍可完成、信封角色隔离。`check:prompts` **15/15**；改动的 TS 文件 typecheck **0 条**，仓库仍有 12 条既有 Web UI/i18n 诊断；`git diff --check` 通过。独立 Review 复审 **PASS**（首轮非阻塞 P2/P3 已修），无全量套件/浏览器 E2E（focused）。

**边界**：警告不做“只减不增”硬棘轮、不保存 Task 起始字节数、不新增 cron 或 schema；精确硬边界等值未单测（按“超过”语义为软警告）。提示词按进程缓存，生效需重启工作台；未自动改写已有超限项目。

### 2026-12-17 · Worktree 分支生命周期、对账与受控合并

**问题**：终态/取消 Worktree 记录会长期停在 active/branch_kept，与真实 Git 脱节；成员在沙箱里运行 `git worktree remove` 会留下 `.git/worktrees` 半注销；新 Chief 会话不能替旧终态 Task 合入/清理；主区脏或占用时合并入口信息不足，且自动 `git gc` 可能写只读 common `.git`。

**实现**：`workspace-reconcile.ts` 幂等修复终态 active/landing/branch_kept 缺失记录（按磁盘存在性，不把缺失分支猜成 merged，不删仍存在目录；转 removed 时清旧 blockReason；终态 landing 不再被 recoverLandings 复活为 paused）。新增共享 `workspace-cleanup.ts` / `workspace-merge.ts`：宿主清理与 Chief `task(op=cleanup)` 共用、在 repo 锁内校验 revision，默认拒绝 dirty worktree/未合入分支；Chief `task(op=merge)` 对同项目任意 Chief 开放，同项目终态 Task 可收口，主分支未移动且干净时 ff-only，脏/前移/冲突/空分支返回 blocker 且主区零写入；跨 Chief 操作 invalidate 推给 Task owner。`deletion-gate.ts` 拒绝 Agent shell 的 `git worktree add/remove/prune/move/repair`；`os-sandbox.ts` 的 linked-worktree settler 只写自身 gitDir 与共享 objects/refs/logs，并注入 `gc.auto=0`。合并预览返回主区 dirtyPaths 与 in_place/legacy 占用 Task，Workspace 弹窗展示禁用原因与具体文件/占用者。

**验证**：独立 Test **passed**（`.dev/work/worktree-branch-lifecycle-20261217/test.md`）：broad 命令 `npm --prefix kaiming test -- test/workspace-reconcile.test.ts test/worktree.test.ts test/task-tools.test.ts test/deletion-gate.test.ts test/runtime.test.ts test/os-sandbox.test.ts test/server-write.test.ts test/server-read.test.ts test/web-i18n-keys.test.ts` **9 文件 / 235 用例通过**；`check:prompts` **15/15**；webapp typecheck/build 通过；根 typecheck 仍为既有 12 条 Web UI/i18n 诊断（改动文件 0 条）；`git diff --check` clean。独立 Review 两轮 **passed**（首轮 blocking 终态 landing 复活已修；非阻塞跨 Chief invalidate、cleanup 锁、合并弹窗主区事实、陈旧 worktree 注册、测试记录均已修并复核）。独立 Node 探针覆盖 cleanup dirty/unmerged/lock、mergeRetainedBranch blockers、跨 Chief merge invalidate、preview occupants、settler 写根 allow-list。

**边界**：Phase 2（自动迁移暂停 in_place、主区脏 stash/pop、主分支前移集成队列、MCP 新工具面、全量 Worktree-first）未实施；未跑全量套件和真实浏览器回归，WorkspacePage 仅 typecheck/build 验证。Test 报告记录若干非阻塞 committed 回归缺口（cleanup/mergeRetainedBranch 直接拒绝用例、跨 Chief merge invalidate、preview main.tasks、精确 settler 根 allow-list、completed terminal landing），行为已由独立探针覆盖。提示词和部分运行时改动需重启工作台生效；不新增数据库 schema、不放宽沙箱写权限。

### 2026-12-18 · 定时任务框架与并行批次监控（scheduled jobs / parallel_watch）

**实现**：Store schema v25→v26 新增 `scheduled_jobs`（jobId、projectId、kind、intervalMs、oneShot、payload、status、nextRunAt、lastRunAt、lastError、revision）与 `(status, nextRunAt)` 索引，提供创建/读取/到期扫描/最小下次运行时间/revision CAS 更新与按 Chief 查询 Task。新增 `runtime/scheduled-jobs.ts` 的 `JobScheduler`：只按 active job 最小 `nextRunAt` 设置一个 unref 动态 timer，无 active job 零定时器；handler 支持 noop/trigger/complete/fail，trigger 经 `Store.acceptInput` 稳定 `requestKey` 入队并 notify worker；handler/存储读失败记录日志不拖垮服务，`stop()` 清理 timer。新增 `runtime/parallel-watch.ts`：spawn 批在同一 SQLite 事务创建会话、首条输入、批次回执与 `parallel_watch` one-shot job；全部子会话无 queued/processing/interrupted 输入、无 pending interaction、Task 终态（completed/cancelled 或无 Task 的失败/停止输入）后，且原主管未归档、无未结束 Task/挂起输入时，投递带事实与确认 `authorizationRef` 的稳定 `system_notice`；重放/崩溃窗口幂等，原主管忙则等待。`session(op=spawn)` 确认文案与返回增加监控/`watchJobId`，不自动合并或写 `.git`；`main.ts` 注册并随服务启停。产品/技术文档与 chief 提示词同步。

**验证**：`npm --prefix kaiming test` **88 文件 / 917 用例通过**；定向 `scheduled-jobs.test.ts`（7）、`parallel-watch.test.ts`（8）、`session-spawn.test.ts`（12）、`session-spawn-entry.test.ts`、`store.test.ts` 通过；`check:prompts` **15/15**；`git diff --check` clean；typecheck 仅剩 12 条既有 `test/web-i18n-keys` / `webapp/src/v6/i18n/catalog` 诊断，改动文件 0 条。独立 Review 首轮 **passed**（无阻塞；4 项非阻塞：归档源主管/定时 tick 未捕获异常/spawn 回归断言与 job 后回滚/验证记录与补充用例，均已修复并复跑/复审）。测试含负向控制：无效 payload → job failed；CAS 旧 revision 冲突；源主管忙不唤醒；归档源主管等待恢复；job 插入后异常整批回滚；已有 notice 崩溃窗口不重复。

**边界**：本轮只实现调度核心与 `parallel_watch`；Git Issue 等后续插件未实现，仅保留 `JobHandler` 接口；无前端定时任务管理界面；原生 timer 回调与多进程并发 CAS 未做真实长跑 soak，服务重启恢复由静态路径与单测/定向测试覆盖；改提示词需重启工作台生效；重试未自动唤醒已归档且长期不恢复的源主管会保持 active 直到恢复或人工处理。
