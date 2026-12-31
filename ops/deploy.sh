#!/bin/zsh
# Ships the committed state to the game server, reachable only inside the tailnet. Addresses live in ops/.env.local.
# The family's words, photos and recordings live in ~/lautlinge/data there and are never touched.
set -euo pipefail
export PATH=/opt/homebrew/bin:$PATH
root=${0:A:h:h}; source $root/ops/.env.local; host=$GAME_HOST; url=$GAME_URL
[[ -z $(git -C $root status --porcelain) ]] || { print "commit first"; exit 1; }
cd $root; npm run -s check; node ops/build.ts; node --test test/*.test.ts > /dev/null || { print "tests failed, nothing shipped"; exit 1; }
sha=$(git rev-parse --short HEAD)
ssh -o BatchMode=yes $host 'mkdir -p ~/lautlinge/releases ~/lautlinge/data && chmod 700 ~/lautlinge/data'
rsync -a --delete dist server src package.json ${host}:lautlinge/releases/$sha/
rsync -a ops/ensure.sh ${host}:lautlinge/ensure.sh
print "export LAUTLINGE_DOOR=$LAUTLINGE_DOOR" | ssh $host 'cat > ~/lautlinge/door.env'
ssh $host "zsh -s $sha" <<'R'
export PATH=/opt/homebrew/bin:$PATH; cd ~/lautlinge
old=$(readlink current || true); [[ -n $old && $old != releases/$1 ]] && ln -sfn $old previous
ln -sfn releases/$1 current; ls -1dt releases/* | tail -n +5 | xargs rm -rf
{ crontab -l | grep -v 'lautlinge/ensure'; print '* * * * * $HOME/lautlinge/ensure.sh >/dev/null 2>&1'; print '@reboot $HOME/lautlinge/ensure.sh >/dev/null 2>&1'; } | crontab -
pkill -f 'node.*lautlinge/current/server/serve[.]ts'; sleep 0.5; ./ensure.sh
tailscale serve --bg --https=8445 http://127.0.0.1:4495 > /dev/null
R
v=$(command cat dist/VERSION); for i in {1..20}; do curl -sf -m 3 $url/ | grep -q "/a/$v/" && { print "live: $sha  $url"; exit 0; }; sleep 0.5; done
print "no answer from $url"; exit 1
