#!/bin/bash
# Installs each dependency individually to avoid OOM kills on low-memory servers.
# Run with: bash install-deps.sh

set -e

DEPS=(
  "@next-auth/prisma-adapter@^1.0.7"
  "@prisma/adapter-pg@^7.2.0"
  "@prisma/client@^6.19.2"
  "@radix-ui/react-dialog@^1.1.15"
  "@radix-ui/react-popover@^1.1.15"
  "@radix-ui/react-select@^2.2.6"
  "@radix-ui/react-separator@^1.1.8"
  "@radix-ui/react-slot@^1.2.4"
  "@radix-ui/react-switch@^1.2.6"
  "@radix-ui/react-tabs@^1.1.13"
  "@radix-ui/react-toggle@^1.1.10"
  "@reduxjs/toolkit@^2.9.0"
  "bcryptjs@^3.0.2"
  "class-variance-authority@^0.7.1"
  "cmdk@^1.1.1"
  "jsonwebtoken@^9.0.2"
  "lucide-react@^0.576.0"
  "next@16.1.6"
  "next-auth@^4.24.11"
  "pg@^8.17.1"
  "react@19.2.3"
  "react-dom@19.2.3"
  "react-redux@^9.2.0"
  "redux-persist@^6.0.0"
  "socket.io@^4.8.1"
  "socket.io-client@^4.8.1"
  "tailwind-merge@^3.4.0"
  "uuid@^13.0.0"
  "winston@^3.18.3"
  "winston-daily-rotate-file@^5.0.0"
  "zod@^4.1.11"
)

DEV_DEPS=(
  "prisma@^6.19.2"
)

NPM_CACHE=$(mktemp -d)
FLAGS="--no-audit --no-fund --legacy-peer-deps --cache $NPM_CACHE"

cleanup() {
  echo ""
  echo "=== Cleaning up npm cache ==="
  rm -rf "$NPM_CACHE"
}
trap cleanup EXIT

echo "=== Installing production dependencies ==="
for pkg in "${DEPS[@]}"; do
  echo "→ Installing $pkg"
  npm install $FLAGS "$pkg" || echo "⚠ FAILED: $pkg — continuing"
done

echo ""
echo "=== Installing dev dependencies ==="
for pkg in "${DEV_DEPS[@]}"; do
  echo "→ Installing $pkg"
  npm install $FLAGS --save-dev "$pkg" || echo "⚠ FAILED: $pkg — continuing"
done

echo ""
echo "=== Removing build-only dependencies ==="
REMOVE=(
  "eslint"
  "eslint-config-next"
  "typescript"
  "tailwindcss"
  "@tailwindcss/postcss"
  "@types/jsonwebtoken"
  "@types/node"
  "@types/pg"
  "@types/react"
  "@types/react-dom"
  "@types/react-transition-group"
  "@types/uuid"
)

for pkg in "${REMOVE[@]}"; do
  echo "→ Removing $pkg"
  npm uninstall "$pkg" 2>/dev/null || true
done

echo ""
echo "=== Done ==="
