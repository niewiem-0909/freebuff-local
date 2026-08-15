#!/usr/bin/env bash
#
# Quick installer for running freebuff locally on Arch Linux.
# Usage:  bash install-arch.sh [model]   (model defaults to qwen3:4b)
#
# Run this from INSIDE the freebuff repo (copy the repo to Arch first,
# e.g. scp -r freebuff archhost:~/).
# Installs: base-devel, bun, ollama, pulls a small local model, creates a
# no-thinking variant, and installs a `cb` launcher to /usr/local/bin.
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MODEL="${1:-qwen3:4b}"
export PATH="$HOME/.bun/bin:$PATH"

echo "[1/6] Installing system packages (base-devel, ollama)..."
sudo pacman -S --noconfirm --needed base-devel curl ollama

echo "[2/6] Installing bun..."
if command -v bun >/dev/null 2>&1; then
  echo "      bun already installed"
else
  curl -fsSL https://bun.sh/install | bash
fi

echo "[3/6] Starting ollama service..."
sudo systemctl enable --now ollama 2>/dev/null || true
if ! command -v ollama >/dev/null 2>&1; then
  export PATH="$PATH:/usr/lib/ollama/bin"
fi
for i in $(seq 1 30); do
  if curl -sf http://127.0.0.1:11434/api/version >/dev/null 2>&1; then
    break
  fi
  sleep 1
done
curl -sf http://127.0.0.1:11434/api/version >/dev/null 2>&1 \
  || { echo "ERROR: ollama did not start"; exit 1; }

echo "[4/6] Setting up local model ($MODEL)..."
cd "$REPO"
bun scripts/use-small-model.ts --model="$MODEL" --ctx=8192

echo "[5/6] Installing cb launcher to /usr/local/bin/cb..."
sed "s|^REPO=.*|REPO=\"$REPO\"|" cb.sh | sudo tee /usr/local/bin/cb >/dev/null
sudo chmod +x /usr/local/bin/cb

echo "[6/6] Done. Open a new terminal and run:  cb"
