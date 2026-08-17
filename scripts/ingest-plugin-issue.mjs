const headings = new Map()
for (const block of (process.env.ISSUE_BODY ?? '').split(/^### /m).slice(1)) {
  const newline = block.indexOf('\n')
  if (newline < 0) continue
  headings.set(block.slice(0, newline).trim(), block.slice(newline + 1).trim())
}

const sourceLabel = headings.get('来源')?.toLowerCase()
const packageName = headings.get('npm 包名')
const repository = headings.get('GitHub 仓库')
const requestedVersion = headings.get('版本、Tag 或 Commit SHA')
const empty = (value) => !value || value === '_No response_'
const source = sourceLabel === 'npm' ? 'npm' : 'github'
const payload =
  source === 'npm'
    ? {
        source,
        packageName: empty(packageName) ? undefined : packageName,
        version: empty(requestedVersion) ? undefined : requestedVersion,
      }
    : {
        source,
        repository: empty(repository) ? undefined : repository,
        ref: empty(requestedVersion) ? undefined : requestedVersion,
      }

if (
  (source === 'npm' && !payload.packageName) ||
  (source === 'github' && !payload.repository)
) {
  throw new Error('Issue Form 缺少与来源匹配的包名或仓库。')
}
const apiUrl = process.env.DSHHUB_API_URL?.replace(/\/$/, '')
const publishToken = process.env.DSHHUB_PUBLISH_TOKEN
if (!apiUrl || !publishToken) throw new Error('缺少 DSHHUB API Action Secret。')

const response = await fetch(`${apiUrl}/v1/submissions`, {
  method: 'POST',
  headers: {
    authorization: `Bearer ${publishToken}`,
    'content-type': 'application/json',
    'x-dshhub-publisher': process.env.ISSUE_AUTHOR ?? 'github-issue',
  },
  body: JSON.stringify(payload),
  signal: AbortSignal.timeout(20_000),
})
const result = await response.json()
if (!response.ok) {
  throw new Error(`Hub 拒绝 Issue 提交：${result.message ?? response.status}`)
}

const issueNumber = process.env.ISSUE_NUMBER
const repositoryName = process.env.GITHUB_REPOSITORY
const githubToken = process.env.GITHUB_TOKEN
if (issueNumber && repositoryName && githubToken) {
  await fetch(
    `https://api.github.com/repos/${repositoryName}/issues/${issueNumber}/comments`,
    {
      method: 'POST',
      headers: {
        accept: 'application/vnd.github+json',
        authorization: `Bearer ${githubToken}`,
        'content-type': 'application/json',
        'x-github-api-version': '2022-11-28',
      },
      body: JSON.stringify({
        body: `已进入 DSH Hub 发布队列。\n\n- Submission: \`${result.id}\`\n- 状态：\`${result.status}\``,
      }),
      signal: AbortSignal.timeout(20_000),
    },
  )
}

process.stdout.write(`${JSON.stringify(result)}\n`)
