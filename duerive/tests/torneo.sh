#!/bin/bash
# uso: tests/torneo.sh [difficile] [difficile] [partite per processo]
cd "$(dirname "$0")/.."
npx rolldown tests/torneo.ts --platform node -o node_modules/.torneo.mjs >/dev/null
for i in 1 2 3 4; do node node_modules/.torneo.mjs $((i*10000)) ${3:-80} ${1:-difficile} ${2:-difficile} & done | node -e '
const R={},S={};for(const l of require("fs").readFileSync(0,"utf8").trim().split("\n")){const{r0,s}=JSON.parse(l);for(const k in r0)R[k]=k=="max"?Math.max(R[k]||0,r0[k]):(R[k]||0)+r0[k];for(const k in s){S[k]??=[0,0];S[k][0]+=s[k][0];S[k][1]+=s[k][1]}}
R.t/=R.n;R.crolli/=R.n;console.log(JSON.stringify(R));console.log(Object.entries(S).map(([k,[a,b]])=>[k,Math.round(100*a/b),b]).sort((a,b)=>b[1]-a[1]).map(x=>x.join(" ")).join("  "))'
