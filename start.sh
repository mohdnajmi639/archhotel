#!/usr/bin/env zsh
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
export PATH="$DIR/.runtime/node/bin:$DIR/bin/protoc/bin:$PATH"
exec node "$DIR/scripts/start-hotel.mjs" "$@"
