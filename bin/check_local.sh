#!/usr/bin/env bash
# Validate a local student submission before opening a Pull Request.
# Usage: bash bin/check_local.sh <SLUG> [base_branch]
set -euo pipefail

if [ $# -lt 1 ]; then
  echo "Usage: bash bin/check_local.sh <SLUG> [base_branch]"
  echo "Example: bash bin/check_local.sh 2026-12-15-group01-demo-scaling-laws"
  exit 1
fi

SLUG="$1"
BASE="${2:-main}"

CHANGED_FILES=()
if git rev-parse --verify "$BASE" >/dev/null 2>&1; then
  while IFS= read -r line; do
    [ -n "$line" ] && CHANGED_FILES+=("$line")
  done < <(git diff --name-only "$BASE"...HEAD)
fi

# Also include uncommitted & untracked files in working tree
while IFS= read -r line; do
  [ -n "$line" ] && CHANGED_FILES+=("$line")
done < <(git status --porcelain | awk '{print $NF}')

# Deduplicate
UNIQUE_FILES=()
while IFS= read -r line; do
  [ -n "$line" ] && UNIQUE_FILES+=("$line")
done < <(printf '%s\n' "${CHANGED_FILES[@]}" | sort -u)

python3 bin/filter_paths.py "$SLUG" "${UNIQUE_FILES[@]}"
