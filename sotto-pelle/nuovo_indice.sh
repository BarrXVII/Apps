#!/bin/bash
# nuovo_indice.sh cartella "titolo" Fam1 file1 Fam2 file2 peso2 : pagina del video con i suoi due caratteri
cd "$(dirname "$0")"; F=../node_modules/@fontsource
sed -e "s#<title>.*</title>#<title>Sotto pelle: $2</title>#" -e "s#family:Dela;src:url([^)]*)#family:$3;src:url($F/$4)#" -e "s#family:Chakra;font-weight:700;src:url([^)]*)#family:$5;font-weight:$7;src:url($F/$6)#" -e "s/80px Dela/80px $3/; s/700 40px Chakra/$7 40px $5/" coca/index.html > $1/index.html
