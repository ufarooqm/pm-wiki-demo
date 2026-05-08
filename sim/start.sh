#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
echo ""
echo "Starting PM Wiki Demo simulator..."
echo "Browser will open at http://localhost:3737"
echo ""
sleep 1
(sleep 1.5 && open "http://localhost:3737") &
exec node server.js
