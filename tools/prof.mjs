// Time per render pass: node tools/prof.mjs hero crash soar
import {bundle,open} from './browser.mjs';
const {b,p}=await open(await bundle());for(const s of process.argv.slice(2)){const q=await p.evaluate(s=>{const o={};for(let k=0;k<4;k++){if(k==1)window.PROF={};const t=performance.now();window.shot({s,t:1.5+k/30});if(k)o.total=(o.total||0)+performance.now()-t}for(const k in PROF)o[k]=PROF[k];for(const k in o)o[k]=Math.round(o[k]/3);return o},s);console.log(s,JSON.stringify(q))}await b.close();
