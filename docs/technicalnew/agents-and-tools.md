# 角色、工具与上下文契约

产品依据：[任务交付](../productnew/modules/delivery.md)、[主管对话](../productnew/modules/chief-conversation.md)、[项目知识](../productnew/modules/project-knowledge.md)、[待办与规格](../productnew/modules/backlog-and-specs.md)。字段唯一在本页，待办格式见 [F](backlog-format.md)，通用交互见 [M5](messaging-and-collaboration.md#m5-统一交互与授权)。当前为待实现契约。

## G1 角色与工具集合

| roleId | 责任 | 能力（Pi 原生文件工具按 Task 类型裁剪） |
|---|---|---|
| chief | 用户讨论、总体 Plan、阶段/步骤、委派、业务判断与收口 | read/grep/find/ls/bash/inspect；五个核心工具、task（全 op）、backlog（全 op）、project、session(op=spawn)、question、web_search、web_fetch、browser |
| designer | 产品分析、模块内聚、规格与切片、适用技术架构/契约 | read/grep/find/ls/write/edit/bash、backlog（list/get/add/edit）、agent_report、task(op=get)、question、web_search、web_fetch |
| developer | 实现指定目标，内置单元/TDD 自查（D-05） | read/grep/find/ls/write/edit/bash、codemode、agent_report、task(op=get)、backlog.list/get、question、web_search、web_fetch、browser、gui |
| reviewer | 独立检查验收与范围、Plan 和实际成果 | read/grep/find/ls、agent_report、task(op=get)、question、web_search、web_fetch、browser（只读动作） |
| tester | Review 后独立端到端集成/E2E 验收（D-05） | read/grep/find/ls/bash、codemode、agent_report、task(op=get)、question、web_search、web_fetch、browser、gui |
| settler | 更新已验证知识/记录，保存成果，关闭待办 | read/grep/find/ls/write/edit/bash、agent_report、task(op=get)、backlog（list/get/add/close/edit）、question |
| investigator | 独立只读调查/恢复核实 | read/grep/find/ls、agent_report、task(op=get)、question、web_search、web_fetch、browser（只读动作） |

所有角色使用同一 Pi 原生交互适配。前后端是 developer.specialization。专业 Session 必须绑定 Task，不能再委派。身份/Task/工具 op 由宿主固定，不靠模型参数切换。read Task 不开放项目写工具、backlog 或任意 bash；agent_report 仍可写 Server 报告。write Task 中 Reviewer 依然只读。主管持有 `bash` 用于观察和运维（ssh、curl、docker、端口、日志、环境检查、git-ignored 本地环境文件），并保留只读 `inspect`（固定 argv 的 git status/log/diff/show/rev-parse）与 read/grep/find/ls 核实实际状态；它不持有 write/edit，追踪文件的项目修改、测试执行与结算提交由专业 Session 承担。每次主管 bash 后，宿主比较 HEAD、porcelain status 与脏文件内容，发现变化就在工具结果中追加审计告警并标 `isError`；这是审计，不是回滚，执行边界由 P3-1 OS 沙箱负责（见下条）。待办文件只经 `backlog` 工具写入。设计与文档整理需要移动或删除文件（归档、改名、去掉重复正文）时用 bash（普通 `mv`/`rm`）：Pi 没有 rm/mv 工具，不另造文件管理工具；移动后同步引用，不留下两份正文。Local 工具允许列表是角色白名单，实际执行边界由 OS 沙箱；业务范围和命令影响仍由 Agent 判断，实际交付状态由程序核对。investigator 不持有 bash/write：需要执行脚本或测试才能核实时，在报告中把对应 check 标为 `not_run`，写明最小复现命令和缺失证据，由主管在适用阶段派 tester；结果作为证据回到核实，不改变 investigator 的只读身份，也不新增执行工具。
**codemode（Pi 批量脚本工具）只对 developer/tester 开放**：一个模型回合内由 QuickJS 沙箱执行一段脚本，嵌套调用本角色已允许的工具并只把脚本输出交回模型。嵌套调用走同一工具管道，allowlist、`tool_call` hooks、删除门禁与文件边界不变；read Task 中脚本同样调不到 bash/write。宿主对每个 session 预装该扩展（inactive），未列入 allowlist 的角色不受影响。browser 动作在脚本内顺序 `await`，不对同一页面 `Promise.all`；视觉截图仍由脚本外的直接 browser 调用产生（脚本只拿到截图的文字事实，拿不到图片附件）。
**bash 超时由宿主兜底**：模型未传 `timeout` 时，宿主扩展为每次 bash 调用注入默认值（`KAIMING_BASH_TIMEOUT_SECONDS`，默认 600 秒；0 关闭），显式值优先。超时是工具错误结果，模型可换命令或加大超时重试，不会把整个 run 拖到 15 分钟 stall。
**shell 门禁与沙箱**：宿主在每次 bash 调用前用文本规则识别**真正删除**的命令——`rm`/`rmdir`/`shred`/`unlink`、`find -delete`、`git clean -f`、`git stash drop/clear`、`git branch -D`，以及脚本里的 `fs.*Sync`/`os.remove`/`shutil.rmtree`。在 `auto|strict` 启动探针生效且当前角色策略为 `workspace-write`（设计/开发/测试）时，普通文件删除由 OS 沙箱限制后直接执行，不再创建确认；`git clean -f`、`git stash drop/clear`、`git branch -D`、`off`、沙箱不可用/未生效、主管只读策略和 settler 仍保留确认。heredoc 正文（`cat > file <<'EOF'`、`python3 - <<'PY'` 等）不按命令扫描，结束后的真实删除仍识别，避免写测试脚本正文里的 `rmSync` 误触发。`git checkout --`、`git restore`、`git reset --hard`、`git push --force` 对非主管角色只是丢弃工作区改动或改写远端历史，不触发确认；主管会话另按 `guardHistory` 对 `git commit`、`merge`/`rebase`/`cherry-pick`、`push --force`、`reset --hard`、`checkout --`/`.`、`restore` 询问，因为主管的 shell 是观察/运维入口，交付提交属于 settler。命中时经已绑定的交互适配器发起 select（持久化 interaction、成员问题呈现在主管频道、等待期间不计 stall）：`Approve once` 执行本次，`Trust all commands in this session` 让本会话后续所有 shell 调用（含删除与主管 history 规则）不再询问——主管的 HEAD/status 审计仍会运行——`Reject` 以 `isError` 工具结果返回原因，模型可换法。信任是显式的会话内选择，Pi 实例重建不重置，进程重启或新建会话后恢复询问。规则先按引号感知的 shell 分段，再只认命令位置（段首、`sudo`/`xargs` 等包装之后、`$(…)`/反引号内），因此 commit 消息、echo 参数、sed/grep 模式里的删除词不误问；这是文本级门禁而非沙箱，绕过写法（base64 解码执行、`ssh host 'git commit'` 等）仍靠工具集白名单（read Task 无 bash）、主管审计与交付核对兜底。无 UI 时拒绝执行。**提示词层同时约束**：base 明确“删除不得伪装”——只允许直接可读的命令，禁止脚本删除、截断覆盖、管道内隐藏、解码执行、换写法重试被拒的删除；specialists 的 shell 段与 chief 的角色正文重复该边界。提示词是软约束，宿主的 select 门禁才是执行边界，两者叠加而不互相替代。当前 `workspace-write` 的 untracked 项目文件不在该免确认保护内；用户已明确接受这一点。

在 P3-1 只读沙箱生效时，主管的 history 规则在 `Trust all` 判断**之前**直接返回 `isError`，信任只影响删除类确认；只有 `off` 模式才保留原来的 history 询问。

**合并 Task 例外（P2-3b）**：合并 Task 的 settler 可以执行最终 `git merge --no-ff` / `git commit` 并记录合并结果；developer 仍只读 `.git`。无冲突的一键合流由宿主执行 `task.workspace.merge`，不经过 settler；两条路径都不允许 rebase。
**文件工具限制在项目目录内**：`read`/`write`/`edit`/`grep`/`find`/`ls` 的路径参数先解析真实祖先（`..`、绝对路径、符号链接都按落点判断），落在项目根之外即拒绝，以 `isError` 工具结果说明原因。active worktree Task 的专业成员，其项目根是该 Task 的 `workspacePath`（来自 Task 行，不接受模型路径）；主管仍以主项目为根，legacy/in-place Task 也回退主项目。只读工具保留一个例外：`agentDir/work`（`web_fetch` 保存的网页、报告、截图）可读；`write`/`edit` 不适用该例外。私有存储的拒绝优先于项目边界，原因仍按私有存储报告。`bash` 不在此规则内——它由 shell 门禁、角色白名单与 P3-1 OS 沙箱共同约束；主管 bash 另有 HEAD/status 审计，但审计不是沙箱。

**主管的 shell 与审计（A，取代 P0-4 的“无 shell”）**：`inspect` 仍用 `execFile` 执行固定子命令表，无 shell；模型只能给 `limit`（1–50）、校验过的 `rev` 与项目相对 `path`，不能传 flag。调用固定带 `--no-pager -c core.fsmonitor=false`，`diff`/`show` 带 `--no-ext-diff --no-textconv`，环境设 `GIT_OPTIONAL_LOCKS=0`/`GIT_TERMINAL_PROMPT=0`，因此 status 不刷新 index、不运行仓库 hook。主管另有 Pi 原生 `bash`，只用于观察/运维；它没有 write/edit，read Task 与 paused hold 仍过滤 bash。每次主管 bash 前后，宿主读 `rev-parse --show-prefix`、`rev-parse --verify HEAD`、`status --porcelain -z --untracked-files=all --no-renames`、`diff --binary HEAD` 以及未跟踪文件的 lstat size/mtime；HEAD、status、脏内容或未跟踪标记任一变化，就在工具结果追加 `chief shell audit` 并标 `isError`，命名路径。审计只覆盖本地项目根内的 git 可见状态：并发成员写入、`nohup` 后台、`ssh` 远端、git-ignored 文件不被归因；未跟踪文件只比较 size/mtime，不比较内容。项目写入、commit、历史改写与工作区丢弃由 P3-1 只读沙箱直接拒绝；审计不是边界，只保留可见性。实现、测试执行与结算提交仍归专业 Session，`task(op=end)` 只观察复核路径的提交事实。
**状态读取失败的审计**：`status` 超时或超限时，`readWorktreeFingerprint` 不再返回 null 让审计静默消失，而是返回 `statusAvailable:false`、`limited:true` 的观察；工具结果追加一条“status could not be read”的提示（只有同时发现 HEAD/内容变化时才标 `isError`）。HEAD 仍尽量比较，diff 在无 tracked 改动时跳过。

**P3-1 OS 执行沙箱（已实现）**：`KAIMING_SANDBOX=auto|strict|off` 是服务端启动环境变量（默认 auto，重启后生效）。`auto`/`strict` 在缺少 macOS `sandbox-exec` / Linux `bwrap` 或启动探针失败时 Fail-Closed 拒绝 bash，绝不静默降级；只有显式 `off` 允许无沙箱执行并在当前工作/会话详情标「保护已关闭」。`auto` 放行 Docker socket，`strict` 禁止；两者都保留网络与 SSH agent，唯一差异是 Docker。角色边界：主管项目与 `.git` 只读；设计/开发/测试工作区可写、`.git` 只读；结算 `.git` 可写（linked worktree 仅本 gitDir 与共享 objects/refs/logs，不开放其他 worktree 管理目录）、hooks 只读；审核/调查/read Task/paused 无 bash。私有数据目录、credential dir 与实际加载的工作台 `.env` 精确禁读/写，仅 `agentDir/work` 只读；子进程环境按 allowlist 清洗（去掉口令、provider key、`PI_SESSION_FILE`）。实时状态由启动探针经 `session.get` / `session.stream.prepare` 返回，历史 `effectiveConfig.sandbox` 只作审计，不能驱动实时徽标。这是本机文件系统边界，不是恶意代码隔离：不可信仓库使用容器/VM/独立用户。

**P3-1a 共享工具链缓存与 tempRoot 生命周期（已实现）**：服务启动建单一共享根 `${XDG_CACHE_HOME:-~/.cache}/kaiming-toolchains`（`KAIMING_TOOLCHAIN_CACHE_DIR` 可覆盖），只对 `workspace-write` 与 `workspace-write-git` 可写；`read-only` 角色不加。默认注入 Go（`GOMODCACHE`/`GOCACHE`）、npm/pnpm（`npm_config_cache`、`npm_config_store_dir`、`pnpm_config_store_dir/cache_dir/state_dir`）、Playwright（`PLAYWRIGHT_BROWSERS_PATH`）、Gradle（`GRADLE_USER_HOME`、`GRADLE_OPTS=-Dorg.gradle.daemon=false`）；`XDG_CACHE_HOME` 指向共享根，不设置 `XDG_CONFIG_HOME`/`XDG_DATA_HOME`。宿主可用 `KAIMING_SANDBOX_WRITABLE_ROOTS`（绝对、已存在、`privatePaths` 后置优先）与 `KAIMING_SANDBOX_EXTRA_ENV`（变量名白名单，值来自宿主 `.env`）扩展；secret 名称即使列入 allowlist 也硬拒绝。共享根只放缓存，不混入宿主 `~/.gradle`/`~/.m2` 配置。显式传入 `tempRoot` 且未给 `cacheRoot` 的测试/嵌入调用把缓存放在 `tempRoot/toolchains`；正式 Server 不传 `tempRoot`，使用持久默认根。Task 终态、`session.delete`、`session.archive(true)` 先 dispose 再删对应 `tempRoot/<s-*|t-*>`；30 分钟 TTL 取 session/input（Task 还要合并成员 session）最新 `updatedAt`，扫 idle 目录并跳过 `processing/queued`；`executeInSandbox` 执行前重建被删的 tempDir。真实内核证据见验证记录 2026-12-05 条目。


## G2 模型工具

五个领域工具由 customTools 注册：task（Task 全流程）、agent_report、backlog、project，以及 question；question 由官方示例移植的内置扩展经 pi.registerTool 注册一次，resourceLoader 显式加载，不增加通用扩展系统。[SDK](https://github.com/earendil-works/pi/blob/v1.0.0/packages/coding-agent/docs/sdk.md)

只读 `inspect` 同样经 customTools 注册，但只发给 chief（G1）；它不是领域工具全集成员，其他角色即使经宿主 union 也取不到。

task、agent_report、backlog、project 按工具级注册 Pi executionMode=sequential；专业只读 task 可沿用原生执行。模式是静态工具配置，不按 op 动态切换，不拆第二套调度器。

宿主 requestKey 从 inputId/调用身份/工具名派生；保存原参数摘要和真实回执，重试不重复创建/保存。模型可见 content 必须含必要 ID、状态与报告事实；outputSchema 声明时 structuredContent 承载同一事实，details 仅展示。错误 isError，不伪造成功。不包装 Pi 原生工具执行/恢复栈。

**执行是顺序的**：一个主管 Session 同时只推进一项未结束 Task，一个 Task 的当前步骤一次只由一个写者改同一份文件。因此模型不携带任何版本/令牌：revision、文件摘要、候选 id、计划版本、报告版本都不出现在任何模型工具的参数里。程序自己记录「本会话上次读到什么」并在事实变化时返回当前内容，不要求模型回显。

### task

一个工具覆盖 Task 全流程，op 选择动作。除 get/list 外均为主管写操作；专业 Session 只能 get 自己所属的 Task。

| op | 参数 → 结果 |
|---|---|
| create | type（read/write）、workKind（design/implement/document/investigate；write 必填，read 省略为 investigate）、goal、scope（一句话范围概述）、acceptanceRefs、basisRefs、planMarkdown（write 必含「验收」一节；越界提示读取其中的「范围」一节）、requiresTest、verificationProfile（implement 必填：visual/focused/broad；visual ⇒ requiresTest=false，focused/broad ⇒ true；Plan 同一声明行不得冲突）、backlogIds?、authorizationRef → taskId/phase/workKind/planRef |
| update | taskId、phase?、summary、nextStep?、blockReason?、status?（active/waiting）、changes?={goal?,scope?,acceptanceRefs?,basisRefs?,planMarkdown?,requiresTest?,verificationProfile?} → 当前 Task/阶段/workKind/成员/下一允许动作（授权引用建 Task 时固定，不在 update 中改写；type/workKind 创建后不变） |
| dispatch | taskId、sessions?[{roleId? 或 sessionId?、label?、instructions、expectedKind?、refs?、dependsOnResultIds?、writeScope?:string[]}]、waitTimeoutMs? → 当前步骤全部成员状态与报告/重叠告警；写角色在 write Task 必须提供非空 writeScope |
| control | taskId、command=pause/resume/cancel → 实际 status 与待处理状态 |
| end | taskId、completionResultId → completed，或 COMPLETION_INCOMPLETE + 缺项清单；主设计 Task 另核对设计产物、原待办关闭和切片引用 |
| get | taskId?（缺省宿主 currentTaskId）、includeResultBodies? → Task/Plan/成员/结果/缺项/nextActions，按显式引用返回报告正文 |
| adopt | taskId、chiefSessionId → 新所有者；停稳相关执行，目标主管无未结束 Task |
| recover | taskId、sessionId、evidenceRefs、resolution=completed/failed/stopped → 核对归属与证据后关闭该 Session 的中断输入；证据不足保持 interrupted |
| list | 无必填参数 → 本项目未结束 Task 摘要（目标、类型/workKind、阶段/状态、范围、backlogIds、验证档、工作区/分支、主管会话；不含报告正文或版本） |
| merge | taskId → 宿主合并已完成且保留的分支（仅 `branch_kept`、主区干净、主分支未移动、无冲突、非空分支）；返回合入提交和清理结果，否则 blockers 且主区零写入；不创建合并 Task |
| cleanup | taskId → 宿主清理终态 Worktree/分支；只接受 terminal Task，默认拒绝 dirty worktree 与未合入分支，不隐式丢用户文件 |

**导航体积警告**：`task(op=get)` 与 `task(op=end)` 的缺项/成功结果可在 `warnings` 中返回非阻塞提醒：`.dev/INDEX.md` 超过 8 KB 软建议或 16 KB 硬建议，或 `.dev/PROJECT.md` 超过 12 KB 软建议或 24 KB 硬建议（按 Task 当前 cwd/worktree 的实际字节数；缺失或读取失败不告警）。`task(op=dispatch)` 的宿主信封在派发给 designer/settler 时附带同一提醒。警告不进入 `gaps`、不拒绝 `end`、不改变 Review/Test 绑定，也不自动改写文件。

**工作区收口**：Chief 的 `task(op=get)`/`task(op=create)` 可在因未结束 `in_place` write Task 被迫进入 Worktree 时返回 `workspaceOccupiedBy`（占用 Task、状态和路径）。`task(op=merge)` 由宿主在仓库锁下执行，只做 ff-only 或返回 blockers，不创建 merge Task、不产生空分支；`task(op=cleanup)` 与 `task.workspace.remove` 共用宿主清理实现。Agent shell 中的 `git worktree add/remove/prune/move` 会被宿主命令门禁拒绝并指向这些宿主操作；这是体验守卫，不是沙箱替代。

**create**：type 仍只有 read/write；workKind 选择完成链，不是新的用户任务类型。write 必须显式给 workKind；read 省略时取 investigate，禁止 write kind。type 与 kind 必须一致：design/implement/document 只能 write，investigate 只能 read。requiresTest：implement 必须显式 boolean；design/document/investigate 必须 false 或省略。verificationProfile：implement 必须显式给出，且与 requiresTest 配对（visual ⇒ false，focused/broad ⇒ true）；Plan 独立行（允许 `**bold**`）声明了不同值时 create/update 拒绝。旧 Task 无该字段时派发回退读 Plan。程序不从 goal 推断 kind、档位或测试责任。

工作链：`design` 初始 design，允许 clarify/analyze/design/review/settle，requiresTest=false；`implement` 初始 plan，允许 plan/design/develop/review/test/settle，`design` 只用于 J-10 补充设计，test 只在 requiresTest=true 时合法；`document` 初始 plan，允许 plan/design/review/settle，requiresTest=false；`investigate` 初始 plan，允许 clarify/analyze/design/plan/settle，无 Review/Test。新 Task 写 `flowVersion=1`；迁移旧 Task 为 0，不校验阶段图。

write 的 `planMarkdown` 必须含一个二级或三级「验收」/`Acceptance`/`Acceptance criteria` 标题，且该节至少一行非空、非标题内容，否则 INVALID_ARGUMENT 并附 `details.missing='acceptance'` 与最小示例；只读 Task 不检查。「范围」/`Scope` 一节不强制存在，但缺失时越界提示为“未声明范围”；越界计算只读这一节，不使用 `scope` 参数。

分配稳定 taskId，按 S6 保存总体 Plan，再事务登记 Task/planRef/currentTaskId/回执。Plan 写目标、范围、依据、步骤/角色、验证、风险与未决事项，规模与任务相称；不预建未来专业 Session。read Plan 可以很短，但不写入项目。authorizationRef 为 {inputId} 或 {interactionId}；程序只校验引用的主体、来源与状态，不解释语义授权范围。

同一待办至多一个未结束 Task（含设计）；同主管至多一项未结束 Task（含暂停）；冲突返回 TASK_BUSY 与已有 Task。`backlogIds` 表示本 Task 实施或设计的待办（0～n 条）：领取与 Task 登记在**同一个事务**内完成，条目必须存在、没有格式问题、状态为 open，否则拒绝并不建 Task；read Task 不得提供。程序不写待办状态——“进行中”从数据库派生显示。taskId 形如 `t-<12 位十六进制>`，旧的 8 位 ID 仍能读取和推进。Task 不必关联待办——设计、调查、知识维护均可不填。

**list**：只读，chief 可见；返回同项目全部未结束 Task，按更新时间降序。它用于排期和避免跨任务写面重叠，不接管任何已有 Task；报告正文、其他项目和版本令牌不进入结果。

**update**：phase 枚举 clarify/analyze/design/plan/develop/review/test/settle，由主管显式记录；提供 phase 表示开始下一步骤，当前步骤成员必须已结束或已明确控制并停稳。`flowVersion=1` 时程序按 workKind 校验目标阶段属于允许集合；目标阶段在完成链中位于当前阶段之前时 `reworkCount+1`。事务保存上一步骤总结、当前 phase，清空 currentSessionIds，保留历史。不提供 phase 仅更新摘要/阻断/下一步。目标或依据实质改变时由主管判断并在 summary 说明，直接保存修订 Plan；提供的 `changes.planMarkdown` 同样检查验收一节，并且验收文本（规范化空白后）与旧版不同时返回 `acceptanceChanged: true`，“已完成的 Review/Test 不覆盖新验收”。不存在「旧报告自动失效」的声明参数——程序的核对见 G3。type/workKind 创建后不变。

**dispatch**：只组织当前步骤。有 sessions 即派发：每项 roleId 与 sessionId 恰有一个——roleId 新建专业 Session，sessionId 对已停稳成员追加剩余工作；**instructions 只有一个位置**。新建成员省略 label/expectedKind 时由宿主按 roleId 取值（不给模型增加必填项）。不带 sessions 表示仅等待当前步骤。整批接纳原子，不出现半批。

派发时宿主把**信封**写进该输入的 Pi payload，而不是 `instructions` 列：Task 身份（type/workKind/phase/role/expectedKind）、目标、新建成员的计划路径与验收摘要（上限 1500 字符）、当前范围核对、implement Task 派发给 developer/tester 时的验证档与上限、分配的 writeScope 与引用、Review/Test/Settle 阶段的最新上游报告（kind/resultId/verdict/body 路径），以及固定的 `agent_report` 收尾契约（review/test 必须带 verdict）。`task_sessions.instructions` 仍只存主管原话，成员抽屉与任务详情不被宿主事实刷屏；续办沿用同一信封。这样成员不必先花回合 `task(op=get)` / 读 Plan 才能开工。

并行规则（BL-07/D-01）：只读工作可任意并行；写工作允许同一 Task 内按模块并行，每个写成员必须声明 writeScope（项目相对路径或 glob）。程序只核对范围**重叠**并告警，不拦截——是否可并行、如何分工由主管判断。同项目多个未结束 write Task 由宿主为每个 Task 分配主工作区或 Worktree；只有主分支未移动且干净时 ff-only，随后移动的主分支只返回 `branch_kept`，需手工合流。

程序按 M2 等待当前步骤全部成员停稳再聚合报告/异常。超时返回状态快照与明确的「继续等待」提示，不 abort 子工作；主管在成员仍运行/排队/等用户时须在同一回合同再次 dispatch 空名单，不得以状态说明结束回合；waitTimeoutMs 缺省 600 秒，按 1–1800 秒夹取——等待期间不计主管看门狗（慢工作属于成员自己的窗口），长开发/测试步骤因此不必每 2 分钟空转一次。不得并发 prompt 同一成员，不续办仍 queued/working/waiting_user/stopping 的成员，不重复已完成成果。暂停/中断 Task 的只读恢复只允许 investigator + expectedKind=recovery。Test 派发前程序核对存在 passed 的独立复核且其步骤成员已停稳，否则 STAGE_NOT_READY；Review 与 Test 不混合同步启动。

**end**：按 G3 核对，成功事务 completed 并释放 currentTaskId；缺项 COMPLETION_INCOMPLETE，已有成果保留。业务完成判断由主管/独立 Agent 负责。

**nextActions**：dispatch/update/get/end 的返回都带「现在允许做什么、缺什么、谁能做」，模型据此行动，不靠试错学习状态机。被拒绝的派发/阶段切换同时返回当前步骤成员状态与当前阶段可派发的角色（phase/status/allowedRoles/members），报错即可行动；`gaps` 只是程序观察到的事实，不代替主管判定完成。

### agent_report

输入：summary、body、basisRefs?、verdict?（passed/failed/blocked）、checks[]、settlement?。

报告种类由成员被派发时的 expectedKind 决定，**模型不再声明 kind**。Review/Test 的 verdict 必填，其他报告可选。同一成员同一轮可以提交多份报告，保留历史；完成核对使用该步骤最近一次通过的独立报告（G3），不需要 supersedes 参数。

每项 checks 为 name/status（passed/failed/blocked/not_run）/command?/exitCode?/reason?/evidenceRefs。真正执行才 passed，真实失败保留 failed，未覆盖说明原因/风险/用户决定。需要主管决策时提交 expectedKind 的正式 blocked 报告并结束当前输入；普通用户问答使用 question。

body 为用户可见的完整正文，按 S6 原子保存：read 报告与 write Task 内的 investigation/recovery 只读报告写 Server，其余 write 报告写项目 `.dev/work/<taskId>/<sessionId>/`；提交时程序记录报告事实与实际交付状态（见 G3），模型不传候选或版本。结算报告是唯一例外：路径固定为 `<taskId>/<sessionId>/settlement.md`，结算先写入并提交该正文（D-07）；**文件已存在且非空时它就是权威正文**——`agent_report` 的 `body` 可以省略（传了也不生效，磁盘字节不被改写），结果带 `bodySource: 'disk'` 便于排查；文件缺失或为空时才要求非空 `body` 并写入（`bodySource: 'param'`）。这样结算不必把数千字 Markdown 重新塞进 JSON 参数（11-13 事故的诱因）。报告保存且 Pi 停稳才算成员结束。正式报告后不继续修改当前成果。

The host checks the formal report against the input that is ending. A member whose input settles without a result for its `expectedKind` is recorded as `failed` / `REPORT_MISSING`, not `completed`; `task.get`, dispatch member state and the Task detail expose that fact, and completion refuses it. The supervisor should continue that same Session with a report-only instruction (same phase) instead of dispatching a replacement review; the missing report is never treated as a pass.

正常结束却没有报告时，宿主先发一次隐藏补交提醒（`display=false`，不进浏览器转录），让成员就已完成的工作补交正式报告；补交成功该输入以 `completed` 落盘。结算成员的提醒直接指向已提交的 `settlement.md` 作为正文（仅在文件缺失时才要求 `body`），不再要求把 Markdown 重传。仍无报告才记 `REPORT_MISSING`——补交只有一次，不会循环，也不会把无报告当成通过。

Review/Test checks are evidence only when actually run. A negative control is recorded `passed` only when its command ran, the known-bad sample was rejected for the expected reason, and `reason` states the bad sample, expected rejection reason, observed rejection and oracle source; `evidenceRefs` carries the acceptance/invariant reference. An unexpected failure stays `failed`. A checker/auditor must self-test with a known-bad sample. A suite with only positive cases, or with expected values copied from current output, is incomplete; the Reviewer reports that as blocking rather than trusting an all-green count. The program records the checks and their status but does not infer oracle quality from their names; that judgment stays with Review/Test and the supervisor (D-05).

### backlog

模型对待办文件的所有写入都经这个工具；用户在编辑器里可以直接改同一份文件，以文件内容为准。格式与容错见 [F](backlog-format.md)，产品规则见 [BL-02～BL-03](../productnew/modules/backlog-and-specs.md)。

| op | 参数 → 结果 | 角色 |
|---|---|---|
| list | state?（open/done/dropped/all，默认 open）、query?、limit? → items（编号、标题、状态、是否就绪、规格引用、更新时间、关联的未结束 Task 及其状态、最近一次已结束的关联 Task（含已取消，用于显示“上一次的 Task 已取消”）、待核对提示）、issues、warnings | 拥有该工具的角色 |
| get | id → 完整条目（含原文）、关联 Task 的真实状态（含最近一次已结束或已取消的关联）、引用/格式问题 | 同上 |
| add | title、body、specRefs? → 新条目；designer/settler 在 Task 内调用时宿主自动把当前 Task 写入 `Task`（产生者），chief/界面新增不写 | chief、designer、settler |
| close | id、state（done/dropped）、note、taskIds? → 新条目 | chief、settler |
| edit | oldText、newText → 重新解析后的 items、issues、warnings。纯文本替换：不刷新 `更新:`、不绑定当前 Task；把已有条目补成设计切片时，`- 规格:`（及适用的 `- Task:`）要写进 newText | chief、designer、settler |

- op 级权限按 roleId 拒绝；developer 只有 list/get，reviewer/tester/investigator 不挂载该工具。
- **不携带版本**：add 在项目锁内分配编号；close 只核对条目存在、没有格式问题、状态为 open；edit 要求 oldText 在文件中恰好出现一次，否则拒绝并返回当前内容，不覆盖。用户在编辑器里的改动由读回核对发现。
- **程序填写来源与操作者**：来源是 `<roleId> <sessionId> / <inputId>`，操作者取当前输入的 actorId；designer/settler 的 add 自动把当前 Task 写入 `Task`，settler 的 close 在关联当前 Task 时默认填 taskIds；chief/界面新增不自动关联 Task。
- **不提供删除**：edit 可以删掉原文，但提示词要求以关闭代替删除；被删条目若仍被 Task 关联，出现“关联的待办不存在”的待核对提示。
- **返回即重新解析**：add/close/edit 都在项目锁内读回，写入后立刻能看出是否写坏；失败时附 BF-2 的格式摘要和相关问题行号。
- **规格引用**：项目相对文件路径，可带 `#标题`（如 `docs/06-页面规格.md#8`）；`06 §8` 这类章节号不是引用，解析不到会出现在 warnings，不当成格式问题、也不影响其他条目。
- **新增范围**：`add` 只用于用户明确要求的工作、本次范围内确认继续的遗留/拆分，以及设计切片；开发、评审或测试中的顺手发现写进报告，不建待办。结算默认只 `close` 已交付项。
- **只读 Task**：backlog 列入 `PROJECT_WRITING_DOMAIN_TOOLS`（取代 requirement），只读 Task 中整个工具不挂载，需要查看时用普通读取。

### question

使用 [Pi v1.0.0 官方 question 扩展](https://github.com/earendil-works/pi/blob/v1.0.0/packages/coding-agent/examples/extensions/question.ts) 的注册方式移植，extensionFactories 加载、pi.registerTool 一次、executionMode=sequential。浏览器版移除 TUI/custom 界面，参数对应通用原生交互：method=confirm/select/input、title、message?、options?、placeholder?；confirm 必需 message:string，select 必需 options:string[]；select/input 的 message 可选，但方案决策的 message 必须自包含，不能依赖用户看不到的 assistant 正文。不增加业务确认类型。

```json
{ "method": "select", "title": "是否把这条件记为待办？", "options": ["记下", "暂不记"] }
```

execute 按 method 调用 ctx.ui.confirm/select/input，传入 signal 和 message；select/input 的 message 放在 Pi 原样透传的第三参数 opts 中，confirm 仍用 message 第二参数。UIAdapter 从 opts 读取非空 message 写入 bridge.ask，因此 interaction 卡片和 Inbox 都能显示完整说明；不修改 Pi SDK 或 interactions schema。UIAdapter 关联当前工具调用，接入层将 interactionId 放入模型可见返回；ctx.ui 原生返回类型不变。统一按 M5 经 WAL/主管通道展示和响应，无独立审批/恢复引擎。

### project

chief 的 op=initialize，输入 files[{path,content}]、reusedAuthorityRefs、requestWriteUse、authorizationRef?。展示真实入口缺口、复用依据、拟写路径/完整内容与影响；需要新决定时内部 ctx.ui.confirm，模型已有明确同意则提供决定引用，程序校验来源/状态而不匹配自然语言范围。

按 S6 保存批准的差异包及文件/回执，实际入口有效才返回 ready。拒绝不写；程序记录本会话上次读到的实际内容，文件被他人修改时返回当前内容要求重新读取，模型不携带版本。失败核对已保存步骤，只补缺项。初始化仍是通用交互，不注册业务确认 kind。

### session

chief 的 `op=spawn` 启动独立主管会话，参数 `targets:[{backlogId, goal, scopeSummary, title?}]`，1～2 项；不接受 `projectPath`、cwd、role/model、任意指令、`authorizationRef` 或 `isolatedWorkspace`。它创建会话、首条输入和一个 `parallel_watch` 一次性定时任务，不创建 Task、不等待、不建立父子关系。

- **准入**：当前会话必须是本项目浏览器 chief、`channel` 为空、`currentTaskId` 为空、无未结束 Task；目标待办必须 open、有 spec refs、无格式问题、未被其他未结束 Task 认领、无未结束 design producer；目标数 ≥2 或项目已有未结束 write Task 时还要求项目有有效 Git 仓库、HEAD 和命名分支。预检失败不弹确认。
- **确认**：工具自己调用 `ctx.ui.confirm`，展示每个 backlogId、goal、估算写面和“最多 2 条、可能 `branch_kept`、不自动合流；批次停稳后宿主唤醒当前主管创建合并 Task”；取消、无答复或中止都不创建任何行。模型不另发 question 后拼 `authorizationRef`。确认后、事务前复检同一组事实。
- **原子落盘**：一个 SQLite 事务创建各 chief session、首条 `kind:'user'` 输入、批次 `parallel_watch` job 与批次回执；首条输入正文由宿主固定模板生成，记录本次确认 interaction，作为各新会话第一次 `task(op=create)` 的用户授权。批次身份由 `sourceInputId` + 排序后的 backlogId 集合确定，goal/title/scopeSummary/instruction/确认 interaction 只是显示或来源，不改变身份；重试返回现有批次与同一 `watchJobId`，事务失败全回滚，不产生半批或孤立 job。
- **通知与监控**：事务提交后宿主向当前 chief 的会话流发 `invalidate{entity:'session'}`、唤醒 worker 并重新安排调度器；通知失败不回滚已提交事实。当前会话立即返回标题/ID 与 `watchJobId`，不等待新会话。`parallel_watch` 由 `JobScheduler` 按 `nextRunAt` 动态调度：子会话仍有 queued/processing/interrupted 输入、pending interaction 或未终态 Task 时 `noop`；全部停稳后，若原主管空闲且无未结束 Task，用稳定 inputId/requestKey 投递一条 `system_notice`（含事实、确认 interaction 与 `authorizationRef:{interactionId}` 示例）后将 job 标为 `completed`；原主管忙或子会话未完成时继续等待。重启后 job 仍在，重复触发由稳定 inputId 去重；旧批次回执可无 `watchJobId`。
- **工作区与合并**：沿用 Task 默认分配；第一条可能 `in_place`，后续 Worktree；主分支前移时只 `branch_kept`。监控器不自动 rebase/合并、不写 `.git`；原主管按通知事实使用 `task(op=merge)`/`task(op=cleanup)` 或创建一个标准合并 Task，由既有 Review/Test 流程收口。

### web_search、web_fetch 与 browser

三项都是"读外部世界"，不改项目文件，因此不计入 `projectReadOnly`，read Task 保留；settler 不持有（它只沉淀已核实成果）。browser 对 reviewer/investigator 恒为只读动作（open/observe/screenshot/console/network/close），在 read Task 也一样，模型无法自我提权；open 只接受 http/https/data/about（拒绝 `file:`，避免把本机文件读进转录）。

- `web_search(query, limit?, recency?)`：按可用性降级——模型同 provider 的检索端点（DeepSeek 复用已配置 key）→ `BRAVE_API_KEY` → 无凭证的 DuckDuckGo 页面。返回 title/url/snippet，并标注 provider；全部失败返回 `Error:` 与各 provider 原因，不伪造结果。单 provider 30s 上限。
- `web_fetch(url, maxChars?, raw?)`：仅 http/https，响应 ≤5MB；HTML 转文本后**全文落盘**到 `<agentDir>/work/<sessionId>/web/<hash>.txt`，只回前 20k 字符（上限 60k）+ 路径，模型用 grep/read 精读（单页文档实测 975KB HTML → 158k 字符）。`<agentDir>/work` 是私有目录里唯一的文件读取豁免区（凭证、数据库、会话文件仍被拒绝，shell 命令仍不得提及私有目录）；响应体按上限流式读取，不信任 `content-length`。
- `browser(action, …)`：action = open/observe/click/type/press/wait/screenshot/console/network/close。observe 给可见交互元素分配 `e1…` 引用，click/type 只接受这种引用；截图写入附件存储、以 image 内容块返回（模型可见），并在文本里给出 attachment id。headless Chromium、每会话一个、空闲 10 分钟关闭；不接用户真实浏览器。缺 Chromium 返回 `BROWSER_UNAVAILABLE`，不假装可用。

### gui（宿主原生 GUI 取证）

`gui(target=screen|region|window, …)` 是 macOS 宿主侧的只读原生像素工具，只对 developer/tester 开放，read Task 保留；它不改项目、不执行任意命令、不启动或操作应用。`target=screen` 可取可选 `display`，`target=region` 必须给整数 `x,y,width,height`，`target=window` 必须给 `windowId`；越界、跨目标字段和未知参数在宿主侧拒绝。成功时 PNG 走同一附件存储，返回 attachment id 和 image 内容块。

它通过已签名的 `GuiCapture.app` helper 调 `CoreGraphics`，helper 是 Screen Recording（TCC）的持权进程；tool 不通过 tester `bash` 运行 `screencapture`，也不扩大 OS 沙箱。构建：`npm --prefix kaiming run build:gui`；然后在 System Settings → Privacy & Security → Screen Recording 给 `Kaiming GUI Capture` 授权一次（列表里没有时点 `+` 选择 `kaiming/native/GuiCapture.app`）。helper 是本地 ad-hoc 签名，重新构建后可能需要重新授权；没有权限时返回 `TCC_DENIED`，不得用替代图或文字冒充截图。其它平台返回 `UNSUPPORTED_PLATFORM`。网页仍用 `browser`；应用自己的窗口优先 `capturePage`，托盘/菜单栏等原生像素才用 `gui`。

### 图片输入（U10）

主管会话可带图片：`POST /api/v1/uploads`（cookie + CSRF，原始字节，png/jpeg/webp/gif，单张 ≤8MB）→ 内容寻址存储 `<agentDir>/attachments/<sha256[:32]>`；`session.input.submit` 的 content 接受 `{type:'image', attachmentId}`（单条 ≤6 张），payload 只存引用；runner 在投递时读盘转 base64 交给 Pi 的 `prompt(text,{images})`。history / 实时快照 / 实时事件统一把 image 块投影成 `{type:'image', id, mimeType}`，浏览器经 `GET /api/v1/attachments/<id>` 取字节——**base64 永不进入浏览器响应**。自定义 OpenAI 兼容 provider 写入 `models.json` 时声明 `input:["text","image"]`，否则 Pi 会静默丢弃图片。

**历史图片归档（上下文）**：Pi 原生历史仍保存图片字节；每次 LLM 调用前，`context` 扩展只把已被后续成功 assistant 消息消费的 tool-result 图片替换为固定文本占位符，保留尚未被回复消费的最近工具批次图片；user 图片不改写。错误/中止的 assistant 不触发归档。占位符不含时间戳、计数或动态 ID，已归档块不再变化，因此只影响尾部消费批次的缓存前缀，原始 `.jsonl` 与附件存储不变。归档是请求级变换，Pi 自身的 tokens/percent 估算仍基于原始会话投影；压缩仍按用户的 `thresholdPercent` 与当前模型 `contextWindow`，不新增固定 token 上限。

## G3 Task 流程、交付核对与完成

Task 仅主管总体 Plan；子 Agent 可自行计划或直接完成目标，不强制文件/审批。Review 依据 Plan 的验收与它引用的规格、Plan 的「范围」、实际交付与证据，不能以作者内部计划代替验收；代码 Task 没有声明范围，或者验收明显按实现结果写成，都是阻断项。程序把实际改动与声明范围的差集列为越界文件，判断仍由 Review 负责。

| 判断/核对 | 责任 |
|---|---|
| Task 类型、适用 Test、角色/步骤、并行分工与授权含义 | 主管依据 D-04 与真实用户决定；独立 Agent 可质疑 |
| 验收是否满足、越界是否合理、问题是否闭合、知识/结算是否完整、依据是否实质变化 | 主管与独立 Agent；写正式报告，不转成自然语言门禁引擎 |
| 身份/归属、当前步骤成员是否停稳、报告身份与种类 | 程序 |
| 复核/测试是否针对当前交付、必要报告是否齐全、真实保存回执、越界文件清单 | 程序；内容判断由 Agent 负责 |

**交付状态的绑定（程序侧，模型不可见）**：保存 Review/Test 报告时，程序对项目文件取内容摘要（排除 `.git`、`node_modules`、`.dev`、工作区已初始化的知识入口，以及 Git 忽略规则排除的未跟踪文件），并随报告记录被摘要的路径清单；Test 沿用最近一次通过复核的同一路径清单，两者可直接比较。完成核对按该清单重算：被复核文件被修改或删除即视为交付已变化，最近一次通过的报告不再作为完成依据，要求重新复核；复核之后新增的记录文件不影响判断。该判定直接体现在 end 的缺项里，不引入候选对象或版本参数。

**Task 级脏基线（P1-1）**：写 Task 创建时，宿主记录当时 Git 已脏文件的内容摘要（`tasks.dirtyBaseline`，v20；只含本项目目录内、交付遍历会观察到的普通文件——`.dev/**`、`node_modules`、符号链接不进基线）。创建时已脏、且内容摘要仍未变的文件属于用户自己的未提交工作，不是本 Task 的偏离：范围核对（`scopeCheck.outOfScope`）、Review/Test 交付快照与完成提交门禁都排除它们，设计 Task 的复核与完成重算也按同一规则过滤，两侧摘要一致。内容摘要一旦变化（本 Task 或任何人改了它），该文件立即进入本 Task 的范围；若变化发生在复核之后，且该路径本来就在复核可覆盖的范围内（代码交付为代码文件；只有文档的交付为文档；设计 Task 为 `.dev/product/**`、`.dev/technical/**`），完成核对要求重新复核。有代码路径时，`docs/**`、根目录 Markdown 与 `.gitignore` 不进入绑定；`.dev/**` 在任何情况下都不进入，因此结算关闭待办或改写文档不会被这道检查挡住。没有 Git 仓库或旧 Task 无基线时不做任何过滤。

范围核对与派发信封的 Scope 行使用当前 Task 的 cwd：active worktree 为 `workspacePath`，其余 Task 回退主项目；不读取 Chief 会话的主项目 cwd。

**主设计的交付绑定**：主设计 Task 的 Review/Test 绑定 `.dev/product/**`、`.dev/technical/**` 的完整快照；`AGENTS.md`、`.dev/INDEX.md`、`.dev/PROJECT.md` 是项目知识入口，由结算保存，不进入绑定，避免结算写导航导致重新审阅。另排除 `.dev/backlog.md`、`.dev/work/**`、`.dev/requirements/**`、`.dev/issues.md`。Review 后新增、修改或删除规格/技术设计都要求重新 Review；关闭原待办不使 Review 失效。

当快照同时含代码路径时，`docs/**` 与根目录 Markdown 视为结算输出，不进入 Review/Test 绑定的路径清单；结算后修改这些文档或提交 Git 不会要求重审重测。若交付本身只有文档（快照没有代码路径），文档仍完整绑定，文档任务不会因此失去复核依据。

只有一份实际交付：同一 Task 内并行写成员按声明的 writeScope 分工，全部停稳后的工作树就是被复核的对象；**组合成果按最终组合重验证**，不汇总各自「通过」的报告。同项目多个 write Task 各自使用主工作区或 Worktree；第一个 Task 的 ff-only 会移动主分支，后续 Task 以 `branch_kept` 保留并需手工合流，不自动 rebase/合并。

read：有效 investigation/recovery 结果、全部成员停稳、无待处理交互/未核实中断即可结束，不强制项目文件或 Git。write：全部专业工作已停稳、无开放交互或未核实中断，最近一次独立复核 passed、requiresTest=true 时最近一次测试 passed、settlement 已保存，且交付状态自该复核后未变化，且当前交付快照中不存在复核未覆盖的可评审路径（复核后新增的代码/文档/设计产物要求重新 Review，无 Git 项目同样生效）；**项目有 Git 时，复核覆盖的交付路径必须相对 HEAD 已提交**（`runtime/git-delivery.ts` 观察，`tools/completion-git.ts` 组合：仓库判定、HEAD、这些路径的 dirty 集合、被 `.gitignore` 排除的路径）。**被 Git 忽略的未跟踪文件不是交付**：Review 的路径清单不包含它们，旧 Review 已记录的这类路径在 end 时也过滤；已跟踪文件即使匹配 ignore 规则仍属于交付，因为 Git 仍能提交它。无仓库或只读 Task 不产生该项。三类事实各自成缺项，不合并：未提交（顶层或内嵌仓库的 dirty 路径）、被忽略（顶层 ignored 路径在核对前已过滤；这里指内嵌仓库根被外层忽略，或内嵌仓库里的交付路径被忽略；先建议移出交付，规则写错时才 `git add -f`）、内嵌仓库未记录（在它自己的仓库里提交后，再由外层记录该仓库；submodule 的合法形态因此可以正常收口）。仓库标记按项目目录向上查找（项目可以位于更大仓库之下）；找到 `.git` 但 git 读不出来（含 git 不可用、gitdir 损坏）一律按缺项阻断，不静默放行；只有向上都找不到 `.git` 才是本机保存；主管声明问题已处理并确认目标满足。缺项保持未完成，不重做未变化成果。提交由 settler 执行（它保留 bash；主管无 shell），程序只观察与拒绝，不代提交。

**Task 记录提交门禁**：write Task 的 `planRef` 与各轮 `bodyRef` 中 `storage: 'project'` 的相对路径也纳入同一套 `ignoredProjectPaths → observeCommit` 检查。未 ignored 的 Plan、历次报告和固定 `settlement.md` 必须相对 HEAD 已提交，否则 `end` 拒绝；`.dev/**` 被 `.gitignore` 忽略时跳过，不误阻塞外部项目。该门禁不替代 Review 的代码交付绑定，也不要求 read Task 产生项目记录。

**交付观察必须可回答**：有 Git 时只对已观察到的路径分批执行 `git check-ignore`；Git 存在但无法判定 ignored 状态时，Review/Test 不记录，`end` 把该事实列为缺项，不能静默把全部路径当作交付。

`.gitignore` 是 workspace policy，不是运行时交付；代码 Task 的 Review/Test 绑定不包含它，结算后补忽略规则不使代码复核失效。任务目标本身就是调整 ignore 规则时，Review 仍按目标检查，但程序不把它作为代码交付摘要。

结算只回填已确认记录；源码/正式规则实质变化重新 Review → 适用 Test。报告和保存事实不能代替业务判断，也不能以模型自称完成替代保存事实。

## G4 规则与上下文装配

```text
chief：Pi 原生说明 + base 完整正文 + chief 完整角色正文
专业：Pi 原生说明 + base 完整正文 + specialists 共同规则正文 + 所选角色完整正文
两者：项目入口 AGENTS.md / .dev/INDEX.md / .dev/PROJECT.md
      + 当前 Task/总体 Plan/授权/控制 + 本次输入及正式依据路径
```

宿主实际读取并注入上述正文，不用角色名、短规则块或链接代替。共同规则唯一位于 [specialists](prompts/specialists.md)；基础规则唯一位于 [base](prompts/base.md)；chief 不注入专业共同规则。各完整角色正文唯一按下表装配，文档状态说明不作为角色正文。

正文提取边界固定：base 从第一个 `## Base rules` 到文件末尾（含 `## Judgment and expression`）；specialists 从 `## Shared rules` 到 `## Role file map` 之前；chief 与各专业角色从 `## Role and goal` 到文件末尾。保留正文内的各节，不只取第一个小节；文档标题/状态说明与角色映射表不进入模型。

base 正文固定写明项目知识目录（`AGENTS.md`、`.dev/PROJECT.md`、`.dev/INDEX.md`、`.dev/product/`、`.dev/technical/`、`.dev/backlog.md`、`.dev/work/<taskId>/`），不依赖某个专业角色正文；chief 正文写明设计完成门禁只读 `.dev/product/` 与 `.dev/technical/`（初始化的入口文件由结算保存，不进入门禁）。design Task 派发给 designer 时，宿主信封追加同一条事实与切片写入通道（新切片用 `add`，`edit` 是纯文本替换）。implement Task 派发给 developer/tester 时，宿主读 Task 的 `verificationProfile` 并追加该档与“验收/验证/派发不得加码、冲突要报告”；旧 Task 该字段为空时回退读 Plan 独占一行的 `verification profile: visual|focused|broad`（值可加粗/反引号），再没有则按 focused 处理。宿主只注入事实，不解析派发命令。

**语言**：注入模型的系统级文本（九份角色提示词正文、项目入口 AGENTS.md、工具描述与 schema、宿主生成的指令与通知）默认使用英文；模型对用户的自然语言回复跟随用户输入语言。检查入口：`kaiming/checks/prompt-language.ts`（按上述边界抽取并断言无中日韩字符、边界可解析、角色正文齐全）。

| roleId / 完整正文 | 本次目标与依据上下文 | 权限及工作环境 |
|---|---|---|
| chief / [chief](prompts/chief.md) | 用户输入、项目入口、当前 Task/Plan、有效决定与正式结果；按需补读 | G1 主管工具及当前 Task ownerEpoch / 只读或修改类型；用 bash 观察/运维、inspect 核实 Git，无 write/edit，不承担实现或结算提交 |
| designer / [designer](prompts/designer.md) | 设计目标、待办与规格、产品/技术索引及选定模块、已确认决定、Plan | 普通文档写入负责人；规格直接写入，待办经 backlog 工具；不默认整项目或所有模块 |
| developer / [developer](prompts/developer.md) | 指定实施目标、规格与 Plan 的验收/范围、必要技术接口、依赖结果、适用单元/集成/E2E 测试入口 | specialization、授权范围、登记工作目录/写入负责人、实际执行配置；待办只读 |
| reviewer / [reviewer](prompts/reviewer.md) | 规格与 Plan 的验收/范围、实际交付、真实证据、越界文件清单 | 独立只读成果；无作者、主管、其他 Reviewer 聊天自评，无任意 bash |
| tester / [tester](prompts/tester.md) | 最近一次通过的独立复核、规格与 Plan 的验收/范围、能观测被改契约的最小真实入口（直接调用/CLI、一次 API 请求或一条浏览器路径）、该入口所需的环境与数据准备依据、真实证据 | 适用测试目录/副本，执行测试及准备临时验收产物；不修改交付源码，无作者/主管聊天自评 |
| settler / [settler](prompts/settler.md) | 有效成果/检查、实际交付、受影响知识入口、遗留与保存安排 | 仅适用结算记录与 Git/本机保存权限，保护无关改动 |
| investigator / [investigator](prompts/investigator.md) | Task 调查目标或被核实输入/事实、选定事实/证据路径 | 只读与已配置检查；不默认任意执行，不改变恢复/完成状态 |

宿主同时提供可读取的规范入口映射：B=待办与规格、D=任务交付、K=项目知识、F=待办文件格式、G=本页角色工具契约、M=消息与协作、S=存储与恢复、I=实现检查、T=技术索引（定位运行与实现检查）。这些内置规范采用只读资源路径，由宿主映射为 read 实际可访问的文件；提示词中的章节简称必须能定位到该入口，不能只留下不可解析的 BL-01、D-02 等名称。只注入入口，不拼接全部规范；按需读具体章节。项目自身 AGENTS/索引继续定位项目补充约束，冲突明确核对，不静默覆盖权威规则。

主管提供的本次 instructions/refs 使用现有工具字段，说明用户结果、本次交付范围、当前步骤、相关模块关系、已确认决定与具体未知；引用总体 Plan、正式规格/规则、适用技术契约和依赖结果，指出关键引用的用途。主管负责选择最小但足够的上下文，专业 Agent 按路径补读；宿主保存真实身份/环境与引用，不另造上下文审批、知识同步或强制文档模板。

提示词分工：base 给共同判断/事实原则，chief 组织整体目标与流程，specialists 给接收分工/报告的共同责任，各角色给本职判断与产出方法。模型必须实际收到相应正文；经验只写在工作记录中不算已植入。产品/技术规则和工具 Schema 继续按原入口读取，角色正文不成为第二份协议。

只注入当前角色，宿主固定并持久记录 actor、taskId（专业必需）、role/specialization、cwd、实际模型/工具集合、规则内容摘要及 Pi 文件绑定。专业 Agent 自行按引用 read；Server 校验归属/可读性，不拼整项目或作者聊天。上下文不充分可补读或提交真实阻断报告，不能把文档描述当实现证据。

压缩/重启由 currentTaskId + task(op=get) 找回真实关系，再按当前正式依据装配；不只靠记忆 ID，不重建已有专业 Session。明确 resourceLoader，不自动加载未知扩展。项目规则变化在安全边界核对并显式更新/交接。角色模型按项目内角色覆盖 → 角色覆盖 → 项目默认 → Server 默认，执行时固定；不可用保留阻断，不静默回退。基础规则落实产品，不新增业务门禁或审批义务。

## G5 模型行为检查

覆盖主管自由讨论不建 Task、专业调查绑定 read Task、主管总体 Plan、验收必填与越界提示、显式阶段更新、按步委派、当前步骤全部成员聚合、超时不取消、原生交互期间父委派保持等待/宿主直接答复、正式 blocked 报告后原 Session 接续、并行 Review 后 Test、返工、真实报告、结算缺项和压缩恢复。统一设计角色还须检查待办转化、模块内聚、切片可独立验收、已有技术依据复用、总图/子图/契约一致、待办只经 backlog 工具写入（不用 bash 改写或调用不存在的操作），以及无设计聊天的独立实施。补充验证验证档上限与冲突报告（Plan 声明 focused 而验证配置/派发要求全量时，成员按档执行并报告）、implement 派发信封包含声明档位、结算不把顺手发现记为待办。补充验证整体判断与有依据的质疑、授权内自主推进、最小上下文分工、文档独立可实施、成熟实现按需采用和结算后入口可接续；具体场景唯一列在 [I4](implementation-checks.md#i4-提示词与真实业务检查)。提示词文字存在不证明模型实际遵守。
