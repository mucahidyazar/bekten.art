import {readFileSync} from 'node:fs'

import {describe, expect, it} from 'vitest'

const dockerfile = readFileSync('Dockerfile.prod', 'utf8')
const checks = readFileSync('scripts/check-release.sh', 'utf8')

describe('Coolify release checks', () => {
  it('runs Playwright against the built standalone server after seeding test fixtures', () => {
    expect(checks).toContain('pnpm db:migrate:deploy')
    expect(checks).toContain('pnpm db:seed:e2e')
    expect(checks).toContain('PLAYWRIGHT_WEB_SERVER_COMMAND="node scripts/start-e2e-production.mjs" pnpm e2e')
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
