@echo off
set "ORIG=%CD%"
cd /d "%~dp0"
set NEXT_PUBLIC_CB_ENVIRONMENT=test
set NEXT_PUBLIC_CODEBUFF_APP_URL=http://localhost:3000
set NEXT_PUBLIC_SUPPORT_EMAIL=support@codebuff.com
set NEXT_PUBLIC_POSTHOG_API_KEY=x
set NEXT_PUBLIC_POSTHOG_HOST_URL=https://us.i.posthog.com
set NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test
set NEXT_PUBLIC_STRIPE_CUSTOMER_PORTAL=https://billing.stripe.com
set NEXT_PUBLIC_WEB_PORT=3000
set FREEBUFF_MODE=true
set CODEBUFF_API_KEY=local
set CB_LOCAL_MODE=true
cd /d "%~dp0cli"
cmd /c "bun scripts/prebuild-agents.ts >nul 2>&1"
bun run src/entry.ts --cwd "%ORIG%"
