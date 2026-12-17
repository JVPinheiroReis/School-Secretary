#!/bin/bash
set -e

if command -v mise >/dev/null 2>&1; then
    eval "$(mise env -s bash)"
fi

npm install
npm run dev
