# DSH Hub 上线部署

## 上线前准备

1. 准备一台安装 Docker 及 Compose v2 的 Linux 主机。
2. 将主域名和 `api` 子域名解析到主机，例如 `dshhub.example.com` 和
   `api.dshhub.example.com`。
3. 在 GitHub 创建 OAuth App：
   - Homepage URL：`https://dshhub.example.com`
   - Callback URL：`https://dshhub.example.com/api/auth/github/callback`
4. 生成数据库密码和至少 32 字节随机发布密钥。
5. 将 `.env.production.example` 复制为 `.env.production` 并填入真实值。

## 启动

```bash
docker compose --env-file .env.production -f compose.production.yaml build
docker compose --env-file .env.production -f compose.production.yaml up -d
docker compose --env-file .env.production -f compose.production.yaml ps
```

Caddy 自动申请并续期 TLS 证书。API、Worker 和 PostgreSQL 不直接暴露到公网。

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
curl -fsS 'https://api.dshhub.example.com/v1/plugins?page=1&limit=20'
```

## 备份

每天对 PostgreSQL 执行逻辑备份，并把备份复制到另一存储位置：

```bash
docker compose --env-file .env.production -f compose.production.yaml exec -T postgres \
  pg_dump -U dshhub -Fc dshhub > dshhub-$(date +%F).dump
```

恢复前应先在临时数据库演练，并验证迁移版本、插件数量和最新 Release 指针。

## 监控与告警

- 对 `/health/live` 和 `/health/ready` 设置一分钟可用性探测。
- 采集容器标准输出，按 `internal_error`、Worker 最终失败和数据库连接错误告警。
- 监控 PostgreSQL 磁盘、连接数、慢查询及 `index_jobs` 队列积压。
- Worker 没有公网健康端口，使用容器重启次数与队列最老任务时间判断状态。

## 安全边界

- Web 会话只保存随机 Token 的 SHA-256 摘要，Cookie 设置为 HttpOnly、SameSite=Lax，
  生产环境启用 Secure。
- Web 不向浏览器暴露内部发布 Token；发布请求通过同源 Route Handler 转发。
- npm 制品限制来源主机、压缩大小、解压大小和文件数，并校验 SRI。
- GitHub 发布固定到真实 Commit SHA，并要求仓库 Owner 与登录发布者一致。
- 当前自动发布策略会拒绝静态分析高风险项，以及声明 shell 或安装脚本权限的插件；
  此类插件需要未来接入人工审核后再开放。
- 当前版本只支持个人 GitHub 仓库发布。组织仓库需要后续增加 GitHub App 安装验证。

## 尚需外部服务配置

- GitHub OAuth App 凭据
- 正式域名和 DNS
- 生产数据库密码、发布密钥、GitHub API Token
- 日志、指标、异地备份和告警平台
