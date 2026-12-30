import {readFileSync} from 'node:fs'

import {describe, expect, it} from 'vitest'

const dockerfile = readFileSync('Dockerfile.prod', 'utf8')
const checks = readFileSync('scripts/check-release.sh', 'utf8')

describe('Coolify release checks', () => {
  it('runs browser journeys on staged sources with an isolated database before commit', () => {
    const hook = readFileSync('.husky/pre-commit', 'utf8')
    const local = readFileSync('scripts/e2e.Dockerfile', 'utf8')
    const browser = readFileSync('scripts/check-browser.sh', 'utf8')

    expect(hook).toContain('git write-tree')
    expect(hook).toContain('git archive')
    expect(hook).toContain('scripts/e2e.Dockerfile')
    expect(local).toContain('playwright install --with-deps chromium')
    expect(local).toContain('sh scripts/check-browser.sh')
    expect(browser).toContain('. ./scripts/test-database.sh')
    expect(browser).toContain('pnpm db:seed:e2e')
    expect(browser).toContain('pnpm lint')
    expect(browser).toContain('PLAYWRIGHT_WEB_SERVER_COMMAND="node scripts/start-e2e-production.mjs" pnpm e2e')
  })

  it('keeps migrations, tests and audit in the server build without browser binaries', () => {
    const database = readFileSync('scripts/test-database.sh', 'utf8')

    expect(checks).toContain('. ./scripts/test-database.sh')
    expect(database).toContain('pnpm db:migrate:deploy')
    expect(checks).toContain('pnpm test:coverage')
    expect([dockerfile, database, checks].join('\n')).not.toMatch(/playwright|chromium|e2e|check-browser/iu)
    expect(dockerfile).toContain('pnpm audit --audit-level=high')
    expect(dockerfile).toContain('RUN --network=none sh scripts/check-release.sh && touch /tmp/tests-passed')
    expect(dockerfile).toMatch(/--mount=type=bind,from=verification[^\n]*test -f \/tmp\/tests-passed/u)
  })

  it('checks production readiness with configured PostgreSQL and storage', () => {
    const runtime = dockerfile.split('FROM base AS runner')[1] ?? ''

    expect(runtime).toContain('HEALTHCHECK')
    expect(runtime).toContain('/api/ready')
    expect(runtime).toContain('CMD ["node", "scripts/start-production.mjs"]')
  })
})
