#!/bin/bash
# unisce fotogrammi e musica nel video finale
cd "$(dirname "$0")"; D=${VIDEO:-.}
ffmpeg -v error -y -framerate 30 -i $D/fotogrammi/%04d.jpg -i $D/bozze/musica.wav -c:v libx264 -preset ${PRESET:-medium} -crf 22 -maxrate 9M -bufsize 14M -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -vf "scale=out_color_matrix=bt709:out_range=tv" -af "loudnorm=I=-14:TP=-1.5:LRA=7" -ar 48000 -c:a aac -b:a 192k -movflags +faststart -shortest "${1:-ubriaco-e-sigaretta.mp4}"
