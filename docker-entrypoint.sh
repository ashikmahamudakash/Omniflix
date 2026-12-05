#!/bin/sh
set -e

# A freshly created Fly/Render volume can be mounted root-owned. The container
# starts as root only so we can hand the data directory to the app user, then
# we drop privileges and exec the server.
if [ "$(id -u)" = "0" ]; then
  mkdir -p /app/.data
  chown -R appuser:appgroup /app/.data
  exec su-exec appuser:appgroup "$@"
fi

exec "$@"