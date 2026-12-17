#!/bin/bash
set -e

if command -v mise >/dev/null 2>&1; then
    eval "$(mise env -s bash)"
fi

pnpm install
pnpm run dev
