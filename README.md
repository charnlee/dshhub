# DSH Hub

DSH Hub is the capability registry and trusted plugin marketplace for DeepSeek
Harness. It serves both people browsing the web and Harness instances resolving,
inspecting, and installing plugins through a stable API.

## Workspace

- `apps/web`: public marketplace and publisher console
- `apps/api`: registry API for the web, CLI, and agents
- `apps/worker`: npm/GitHub indexing and publication worker
- `packages/contracts`: shared manifest and API contracts
- `packages/database`: PostgreSQL schema, migrations, and registry store

The current implementation uses PostgreSQL in normal development and production.
An in-memory preview catalog remains available only when the API/database is not
configured. See [the architecture notes](doc/architecture.md) for system boundaries.

Production deployment and operations are described in
[the deployment guide](doc/deployment.md).

## Implemented capabilities

- Chinese-first marketplace with keyword, category, trust-level and sort filters
- PostgreSQL-backed plugin, immutable release, publisher and submission records
- npm and public GitHub indexing with pinned versions/commits and archive scanning
- duplicate submission suppression, retry leases and a moderator review queue
- approval-gated install plans compatible with the existing Harness plugin command
- GitHub OAuth publishing, Issue Form ingestion, health probes and Prometheus metrics

## Development

Requirements: Node.js 22.19+ and pnpm 10.

```bash
pnpm install
cp .env.example .env
docker compose up -d postgres
pnpm db:migrate
pnpm db:seed
```

Run the web, API, and worker in separate terminals:

```bash
pnpm dev
pnpm dev:api
pnpm dev:worker
```

Before committing:

```bash
pnpm test
pnpm test:integration
pnpm typecheck
pnpm build
pnpm format:check
```

The public API documentation is available at `/documentation/`. A typical client
first calls `GET /v1/plugins`, reviews `POST /v1/plugins/:slug/install-plan`, and
then applies the returned package spec with:

```bash
npx @deepseek-ai/dsh plugin --profile <profile> add <install-plan.install.spec>
```
