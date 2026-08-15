#!/usr/bin/env bash
#
# freebuff local launcher (Arch Linux / Unix). Port of cb.bat.
# The installer rewrites the REPO line with the absolute repo path when it
# installs this to /usr/local/bin/cb.
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ORIG="$(pwd)"
cd "$REPO"

export NEXT_PUBLIC_CB_ENVIRONMENT=test
export NEXT_PUBLIC_CODEBUFF_APP_URL=http://localhost:3000
export NEXT_PUBLIC_SUPPORT_EMAIL=support@codebuff.com
export NEXT_PUBLIC_POSTHOG_API_KEY=x
export NEXT_PUBLIC_POSTHOG_HOST_URL=https://us.i.posthog.com
export NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test
export NEXT_PUBLIC_STRIPE_CUSTOMER_PORTAL=https://billing.stripe.com
export NEXT_PUBLIC_WEB_PORT=3000
export FREEBUFF_MODE=true
export CODEBUFF_API_KEY=local
export CB_LOCAL_MODE=true
export CODESUFF_LOCAL_MODEL="${CODESUFF_LOCAL_MODEL:-qwen3:4b-nothink}"

cd "$REPO/cli"
bun scripts/prebuild-agents.ts >/dev/null 2>&1
bun run src/entry.ts --cwd "$ORIG"
