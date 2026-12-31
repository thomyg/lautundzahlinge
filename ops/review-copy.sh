#!/bin/zsh
# A frozen copy of the built game with its own data for reviewers: ops/review-copy.sh <folder> <port>
export PATH=/opt/homebrew/bin:$PATH; root=${0:A:h:h}; dir=$1; port=$2
mkdir -p $dir && rsync -a --delete $root/dist $root/server $root/src $root/package.json $dir/ && rm -rf $dir/data && mkdir -p $dir/data
print '{"difficulty":"auto","words":[],"sounds":{},"heroes":[{"id":"kind1","name":"Lea","figure":"teal"},{"id":"kind2","name":"Mia","figure":"violet"}]}' > $dir/data/config.json
LAUTLINGE_DATA=$dir/data LAUTLINGE_WEB=$dir/dist LAUTLINGE_PORT=$port nohup node $dir/server/serve.ts > $dir/log 2>&1 &
print "http://127.0.0.1:$port  pid $!"
