#!/bin/bash
# profilo/ritaglia.sh : immagine quadrata 1080 + prova nel tondo, grande e piccolo
cd "$(dirname "$0")/.."; VIDEO=profilo timeout 100 node gira.js prova ${1:-2} "0,1"; cd profilo
for i in 0 1; do ffmpeg -v error -y -i bozze/p00$i.jpg -vf "crop=iw:iw,scale=1080:1080:flags=lanczos" -frames:v 1 bozze/q$i.png
ffmpeg -v error -y -i bozze/q$i.png -vf "scale=600:600,format=rgb24,geq=r='if(lt(hypot(X-300,Y-300),298),r(X,Y),255)':g='if(lt(hypot(X-300,Y-300),298),g(X,Y),255)':b='if(lt(hypot(X-300,Y-300),298),b(X,Y),255)',split=2[a][b];[b]scale=90:90:flags=area,pad=130:600:20:255:white[c];[a][c]hstack" bozze/t$i.png; done
ffmpeg -v error -y -i bozze/t0.png -i bozze/t1.png -filter_complex hstack bozze/foglio.png
