#!/bin/bash
# coda_video.sh cartella file.mp4 : fotogrammi, montaggio e controllo (esito in bozze/esito.txt, foglio in bozze/fine.png)
cd "$(dirname "$0")"; V=$1; O=$V/$2; export VIDEO=$V
{ node gira.js film 1 "" 30 3; PRESET=veryfast ./monta.sh $O; ffprobe -v error -show_entries stream=codec_type,width,height,nb_frames -show_entries format=duration,size -of csv $O; ffmpeg -hide_banner -nostats -i $O -af ebur128=peak=true:framelog=quiet -f null - 2>&1 | grep -E "^ +(I|Peak):"; ffmpeg -v error -y -i $O -vf "fps=1.5,scale=160:-1,tile=12x5" -frames:v 1 $V/bozze/fine.png; echo PRONTO; } > $V/bozze/esito.txt 2>&1
