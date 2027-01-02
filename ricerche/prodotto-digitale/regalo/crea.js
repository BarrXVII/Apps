// node crea.js  ->  domande-prima-di-firmare.pdf
const{chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage();await p.goto('file://'+__dirname+'/domande.html');await p.evaluate(()=>document.fonts.ready);await p.pdf({path:__dirname+'/domande-prima-di-firmare.pdf',preferCSSPageSize:true,printBackground:true});await b.close()})()
