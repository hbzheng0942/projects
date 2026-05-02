#!/bin/bash
export PATH="/opt/homebrew/opt/node@22/bin:$PATH"
cd "$(dirname "$0")/.."
npx vite --port 5173
