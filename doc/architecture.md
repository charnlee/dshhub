# DSH Hub 技术架构

## 产品边界

DSH Hub 是 DeepSeek Harness 的插件目录、发布入口、可信元数据中心和安装计划服务。
npm 与 GitHub 负责保存实际制品或源码；Hub 固定版本、验证来源并生成可审计的安装计划，
但不会代替 Harness 在用户机器上执行安装命令。

## 应用与依赖

- `apps/web`：Next.js 中文市场、插件详情、GitHub OAuth 和发布控制台；组件基于
  shadcn 风格原语，图标使用 Lucide。
- `apps/api`：Fastify 版本化 API，提供搜索、详情、安装计划和内部发布接口，内置
  OpenAPI、限流、CORS、安全响应头和就绪探针。
- `apps/worker`：领取 PostgreSQL 队列任务，解析 npm/GitHub 来源、校验所有权和不可变
  版本、分析制品，再原子发布 Release。
- `packages/contracts`：Manifest、搜索、验证、提交和安装计划的共享 TypeScript 契约。
- `packages/database`：PostgreSQL Schema、迁移、发布者会话、搜索投影、Release 和持久队列。
- `packages/catalog`：仅在未配置 API/数据库时使用的本地演示目录，不参与生产发布。

应用只能依赖共享包；Harness 应通过公开 HTTP API 和契约集成，不能导入 Hub 服务端代码。

## 核心数据流

### 浏览与安装

1. Web 或 Harness 调用 `GET /v1/plugins` 搜索已发布插件。
2. 客户端读取详情及制品完整性、权限、兼容性和静态分析结果。
3. `POST /v1/plugins/:slug/install-plan` 返回结构化 `InstallPlan`。
4. Harness 展示依赖、Bundle、服务、权限和警告，取得用户批准后调用本地插件安装器。
5. Harness 在本机执行健康检查，失败时负责回滚；Hub 不返回供自动执行的任意 Shell 脚本。

### 发布

1. 发布者通过 GitHub OAuth 登录；随机 Web Session 只以 SHA-256 摘要保存到数据库。
2. Web 同源 Route Handler 使用内部发布 Token 将 npm 或 GitHub 提交转发给 API。
3. API 校验请求并在一个事务中创建 `submission` 与 `index_job`。
4. Worker 使用 `FOR UPDATE SKIP LOCKED` 领取任务，失败任务指数退避，达到上限后拒绝。
5. npm 流程校验发布者与 GitHub 仓库 Owner、固定精确版本、下载 tarball 并验证 SRI。
6. GitHub 流程将分支/Tag 解析为真实 Commit SHA，下载该 Commit 的完整归档，
   并记录 SHA-256；不仅依赖 GitHub Tree API 的文件名结果。
7. Worker 检查路径穿越、软链接、体积/文件数、生命周期脚本、原生模块和高风险代码特征。
8. 高风险项或声明 Shell/安装脚本权限的提交直接拒绝；警告级发现进入
   `review_required`，审核员通过后使用已固定的 npm 版本或 Git Commit 重新执行。
9. 通过验证的版本在事务中写入 Release。“最新版本”指针使用 SemVer 比较，
   避免旧版本后发提交造成降级。

## 信任与安全边界

- Caddy 是唯一公网入口，负责 HTTPS；PostgreSQL、API 和 Worker 位于内部网络。
- 浏览和安装计划 API 可公开读取；提交 API 只接受服务端内部 Token，Token 不下发浏览器。
- 发布状态查询同时校验当前 GitHub 发布者，避免跨账号读取。
- npm 下载仅允许受信 Registry 主机和有限重定向，设置超时、压缩/解压大小和文件数上限。
- 数据库中只公开 `published` Release；索引中的中间状态不会出现在搜索结果。
- 相同的活跃提交使用数据库唯一索引去重；Worker 租约超时后任务可被安全重新领取。
- 审核 API 需要内部 Token 与 `moderator`/`admin` 角色，Caddy 禁止公网直访 `/v1/admin/*`。
- 当前静态分析是上线基线，不等同于恶意代码证明。`provenance` 与 `sandboxTest` 在未有独立
  执行器前保持 `pending`，界面不会把它们误报为已通过。

## API v1

- `GET /health/live`：进程存活。
- `GET /health/ready`：数据库就绪。
- `GET /documentation/`：OpenAPI UI。
- `GET /v1/plugins?q=&page=&limit=&category=&trust=&sort=`：分页、筛选和排序。
- `GET /v1/plugins/:slug`：插件详情与验证报告。
- `POST /v1/plugins/:slug/install-plan`：生成需明确批准的安装计划。
- `POST /v1/submissions`：创建发布任务，仅供受信服务端调用。
- `GET /v1/submissions/:id`：读取当前发布者自己的任务状态。
- `GET /v1/admin/submissions`：读取审核队列，仅限内部管理端。
- `POST /v1/admin/submissions/:id/review`：通过或拒绝待审核提交。
- `GET /metrics`：Prometheus 文本指标，生产环境需 Bearer Token。

所有外部客户端应固定使用 `/v1`；新增字段保持向后兼容，破坏性修改使用新的 API 版本。

## 后续演进

1. 增加隔离沙箱、兼容性矩阵、SBOM 和签名/来源证明，提升验证等级。
2. 使用 GitHub App 验证组织仓库权限，并签发短期、可撤销的 Harness CLI Token。
3. 把图标、报告、SBOM 和证明材料迁移到 S3 兼容对象存储。
4. 仅在语义搜索明确上线时引入 pgvector；当前关键词查询保持 PostgreSQL 原生实现。
