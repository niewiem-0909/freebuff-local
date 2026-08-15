@echo off
set NEXT_PUBLIC_CB_ENVIRONMENT=test
set NEXT_PUBLIC_CODEBUFF_APP_URL=http://localhost:3000
set NEXT_PUBLIC_SUPPORT_EMAIL=support@codebuff.com
set NEXT_PUBLIC_POSTHOG_API_KEY=x
set NEXT_PUBLIC_POSTHOG_HOST_URL=https://us.i.posthog.com
set NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test
set NEXT_PUBLIC_STRIPE_CUSTOMER_PORTAL=https://billing.stripe.com
set NEXT_PUBLIC_WEB_PORT=3000
bun sdk/examples/local-ollama.ts %*
