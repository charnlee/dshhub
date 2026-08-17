# DSH Hub 上线部署

## 上线前准备

1. 准备一台安装 Docker 及 Compose v2 的 Linux 主机。
2. 将主域名和 `api` 子域名解析到主机，例如 `dshhub.example.com` 和
   `api.dshhub.example.com`。
   如需保留第二域名，将其填入 `DSHHUB_REDIRECT_DOMAIN`，Caddy 会将它和
   两个域名的 `www` 入口永久跳转到主域名。
3. 在 GitHub 创建 OAuth App：
   - Homepage URL：`https://dshhub.example.com`
   - Callback URL：`https://dshhub.example.com/api/auth/github/callback`
4. 生成数据库密码、至少 32 字节的发布密钥、指标密钥和匿名统计 Salt。
5. 将 `.env.production.example` 复制为 `.env.production` 并填入真实值。
6. 在 `DSHHUB_ADMIN_LOGINS` 中配置管理员 GitHub login，多个账号用逗号分隔。

## 首次部署

```bash
git clone https://github.com/charnlee/dshhub.git /opt/dshhub
cp /opt/dshhub/.env.production.example /opt/dshhub/.env.production
chmod 600 /opt/dshhub/.env.production
# 编辑生产变量后：
/opt/dshhub/scripts/deploy-production.sh origin/main
/opt/dshhub/scripts/install-ops-units.sh
```

Caddy 自动申请并续期 TLS 证书。API、Worker 和 PostgreSQL 不直接暴露到公网。
每次部署会在迁移完成后幂等同步内置精选目录；用户自行提交的插件不会被删除。
生产目录必须是 Git checkout。部署脚本会拉取远端、将目标解析为不可变 Commit SHA、
构建并探活，同时记录当前和前一版本。这样线上运行代码可以准确追溯。

后续发布指定提交：

```bash
/opt/dshhub/scripts/deploy-production.sh <commit-sha-or-origin/main>
cat /var/lib/dshhub/current-revision
```

若新版本探活异常，查看日志后回滚：

```bash
cd /opt/dshhub
docker compose --env-file .env.production -f compose.production.yaml logs --tail=200
/opt/dshhub/scripts/rollback-production.sh
```

数据库迁移采用向前兼容策略；涉及破坏性 Schema 变更时，代码回滚不能代替数据库恢复。

## 发布前检查

```bash
pnpm install --frozen-lockfile
pnpm format:check
pnpm typecheck
pnpm test
pnpm build
```

确认以下接口：

```bash
curl -fsS https://api.dshhub.example.com/health/live
curl -fsS https://api.dshhub.example.com/health/ready
curl -fsS https://dshhub.example.com/api/health
curl -fsS 'https://api.dshhub.example.com/v1/plugins?page=1&limit=20'
curl -fsS -H "Authorization: Bearer $METRICS_TOKEN" \
  https://api.dshhub.example.com/metrics
```

登录管理员账号后，访问 `/admin/reviews` 检查待审核提交。警告级扫描结果会
停留在该队列；高风险结果仍会直接拒绝。

## GitHub Issue 提交入库

仓库包含 Plugin submission Issue Form 和自动入库 Workflow。在 GitHub Actions 中配置：

- `DSHHUB_API_URL`：公网 API 根地址，例如 `https://api.dshhub.example.com`。
- `DSHHUB_PUBLISH_TOKEN`：与生产 API 一致的内部发布 Token。

Workflow 仅处理标题以 `Submit plugin:` 开头的结构化 Issue，成功后会回写 Submission ID。
编辑 Issue 时可能再次触发，数据库去重会复用尚未结束的提交。

## 自动备份与恢复演练

`dshhub-backup.timer` 每天生成 PostgreSQL custom-format 逻辑备份，先通过
`pg_restore --list` 校验，再原子落盘并写 SHA-256；默认保留 14 天：

```bash
systemctl status dshhub-backup.timer
systemctl start dshhub-backup.service
journalctl -u dshhub-backup.service --since today
ls -lh /var/backups/dshhub
sha256sum -c /var/backups/dshhub/dshhub-*.dump.sha256
```

本机备份不能抵御整机或磁盘故障，应由基础设施把 `/var/backups/dshhub` 加密同步到
独立对象存储。恢复前先在隔离数据库演练，并验证迁移版本、插件数量和最新 Release 指针。

## 监控与告警

- `dshhub-healthcheck.timer` 每分钟检查 Web、API live/ready 和 Worker 心跳。
- 失败会写入 system journal；配置 `DSHHUB_ALERT_WEBHOOK_URL` 后还会发送 Webhook。
- 使用 `Authorization: Bearer <METRICS_TOKEN>` 采集 `/metrics`，对队列最旧等待时间、
  失败任务数、待审核数和活跃 Worker 数量告警。
- 采集容器标准输出，按 `internal_error`、Worker 最终失败和数据库连接错误告警。
- 监控 PostgreSQL 磁盘、连接数、慢查询及 `index_jobs` 队列积压。
- Worker 没有公网健康端口，但会定期写入心跳；`dshhub_active_workers` 为 0 时应立即告警。

检查监控运行情况：

```bash
systemctl status dshhub-healthcheck.timer
journalctl -u dshhub-healthcheck.service --since today
```

## 安全边界

- Web 会话只保存随机 Token 的 SHA-256 摘要，Cookie 设置为 HttpOnly、SameSite=Lax，
  生产环境启用 Secure。
- 访问统计只保存加盐后的匿名访客摘要、页面路径和来源域名，不保存原始 IP；
  同一访客一分钟内重复打开同一路径只计一次。
- Web 不向浏览器暴露内部发布 Token；发布请求通过同源 Route Handler 转发。
- npm 制品限制来源主机、压缩大小、解压大小和文件数，并校验 SRI。
- GitHub 发布固定到真实 Commit SHA，下载完整归档扫描并记录 SHA-256，
  同时要求仓库 Owner 与登录发布者一致。
- 静态分析高风险项以及声明 shell 或安装脚本权限的插件会直接拒绝；
  警告级插件需要管理员在审核队列中明确通过。
- 当前版本只支持个人 GitHub 仓库发布。组织仓库需要后续增加 GitHub App 安装验证。

## 尚需外部服务配置

- GitHub OAuth App 凭据
- 正式域名和 DNS
- 生产数据库密码、发布密钥、GitHub API Token
- 日志、指标、异地备份和告警平台
