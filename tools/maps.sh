#!/bin/sh
set -eu
root=$(pwd)
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
g++ -O3 tools/maps.cpp -o "$temp/maps"
cd "$temp"
./maps
for file in stone grain; do convert "$file.ppm" -quality 89 "$root/src/art/$file.jpg"; done
convert peaks.ppm -resize 3072x1290 -quality 86 "$root/src/art/peaks.jpg"
