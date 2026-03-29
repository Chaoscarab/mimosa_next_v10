#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SCHEMA_FILE="$ROOT_DIR/prisma/schema.prisma"
SQL_FILE="$ROOT_DIR/prisma/scripts/backfill_org_owner_members.sql"

if [[ ! -f "$SCHEMA_FILE" ]]; then
  echo "Missing schema file: $SCHEMA_FILE" >&2
  exit 1
fi

if [[ ! -f "$SQL_FILE" ]]; then
  echo "Missing SQL file: $SQL_FILE" >&2
  exit 1
fi

echo "Running owner backfill script..."
npx prisma db execute --file "$SQL_FILE" --schema "$SCHEMA_FILE"
echo "Backfill completed."
