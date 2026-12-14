#!/bin/zsh
set -eu
cd "$(dirname "$0")"
mkdir -p .build
if [[ ! -x .build/detect || native/Detect.swift -nt .build/detect ]]; then
    echo "Preparing Apple Vision on this Mac…"
    swiftc native/Detect.swift -o .build/detect
fi
python3 -B web.py
exec python3 -B guardian.py
