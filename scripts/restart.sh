#!/bin/bash

set -e

SCRIPT_DIR="$(dirname "$(realpath "$0")")"
exec bash "$SCRIPT_DIR/db.sh" restart
