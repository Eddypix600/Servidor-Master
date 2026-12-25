#!/bin/sh
cd "$(dirname "$0")"
PORT="${PORT:-3100}" node server.mjs
