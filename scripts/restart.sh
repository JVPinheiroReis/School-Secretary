#!/bin/bash

set -e

SCRIPT_DIR="$(dirname "$(realpath "$0")")"

bash "$SCRIPT_DIR/stop.sh"
exec bash "$SCRIPT_DIR/start.sh"
