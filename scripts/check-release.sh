#!/bin/sh
set -eu
. ./scripts/test-database.sh

pnpm lint
pnpm type-check
pnpm test:coverage
