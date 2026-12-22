// Still frames: node tools/snap.mjs [--entry film.js] <prefix> '[{"s":"leap","t":3.4,"n":"a"}, ...]'  ->  out/<prefix><n>.jpg
import fs from 'fs';import {bundle,open} from './browser.mjs';
let a=process.argv.slice(2),entry='film.js';if(a[0]==='--entry'){entry=a[1];a=a.slice(2)}const [pre,js]=a;fs.mkdirSync('out',{recursive:true});
const {b,p}=await open(await bundle(entry));const L=JSON.parse(js);
for(let i=0;i<L.length;i++){const u=await p.evaluate(o=>window.shot(o),L[i]);const f=`out/${pre}${L[i].n??i}.jpg`;fs.writeFileSync(f,Buffer.from(u.split(',')[1],'base64'));console.log(f,Math.round(await p.evaluate('window.ms'))+'ms')}
await b.close();
