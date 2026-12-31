#!/bin/zsh
# Runs on the game server from cron, every minute and at boot: starts the server when it is not there.
export PATH=/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin
cd ~/lautlinge || exit 1
pgrep -f 'node.*lautlinge/current/server/serve[.]ts' > /dev/null && exit 0
export LAUTLINGE_DATA=$HOME/lautlinge/data LAUTLINGE_WEB=$HOME/lautlinge/current/dist LAUTLINGE_PORT=4495
[[ -f door.env ]] && source ./door.env # LAUTLINGE_DOOR: the one address that may pass the game on into the home network
nohup node $HOME/lautlinge/current/server/serve.ts >> server.log 2>&1 < /dev/null &
