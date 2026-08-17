# 参与贡献

## 本地验证

```bash
pnpm install --frozen-lockfile
docker compose up -d postgres
pnpm db:migrate
pnpm format:check
pnpm typecheck
pnpm test
pnpm test:integration
pnpm build
```

功能修改应包含对应单元测试；数据库行为应更新迁移并增加集成覆盖。不要提交 `.env`、访问令牌、生产数据库转储或待发布插件制品。

插件提交优先使用网站的发布入口。网站尚不可用时，使用“提交插件”Issue Form；重复的包名、版本和来源会合并处理。
