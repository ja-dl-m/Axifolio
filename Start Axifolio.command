#!/bin/bash
# Double-click to start Axifolio on a Mac. Keep the window open while you edit; close it to stop.
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo
  echo "  Axifolio needs Node.js, which isn't installed on this computer yet."
  echo "  Opening the download page: install the \"LTS\" version, then double-click this file again."
  echo
  open "https://nodejs.org/en/download"
  read -r -p "  Press Enter to close this window..."
  exit 1
fi
node server.js --open
