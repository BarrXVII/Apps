#!/bin/bash
# [VIDEO=caffe BPM=132] ./foglio.sh "battute,..." colonne larghezza : fotogrammi di prova impaginati
cd "$(dirname "$0")"; D=${VIDEO:-.}/bozze; mkdir -p $D; rm -f $D/p*.jpg; L=$(python3 -c "print(','.join(str(float(x)*240/${BPM:-168}) for x in '$1'.split(',')))")
node gira.js prova .5 "$L"; ffmpeg -v error -y -i $D/p%03d.jpg -vf "scale=${3:-330}:-1,tile=${2:-6}x$(python3 -c "import math;print(math.ceil(len('$1'.split(','))/${2:-6}))")" -frames:v 1 $D/f.png
