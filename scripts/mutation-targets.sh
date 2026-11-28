#!/usr/bin/env bash
# Comma-separated logic files a PR must leave without surviving mutants: every changed
# source file plus the source file behind every changed test. The DOM views, the
# translation tables and the entry point are covered by behaviour tests instead.
set -euo pipefail
base="$1"
# A deleted test counts too: removing it can leave its source with surviving mutants.
git diff --name-only --diff-filter=AMRD "$base"...HEAD -- src tests |
  while read -r f; do
    case "$f" in
      tests/*.test.ts) find src -name "$(basename "${f%.test.ts}").ts" ;;
      *) [ -f "$f" ] && echo "$f" ;;
    esac
  done |
  grep -E '^src/.*\.ts$' |
  grep -vE '\.d\.ts$|^src/(main|app)\.ts$|^src/views/(create|reveal)\.ts$|^src/i18n/[a-z]{2}\.ts$' |
  sort -u | paste -sd, -
