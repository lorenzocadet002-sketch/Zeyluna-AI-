#!/usr/bin/env bash
# Internal compatibility alias. User-facing command: zeyluna-install.sh
exec bash "$(dirname "$0")/zeyluna-install.sh" "$@"
