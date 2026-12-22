// Starts Chrome and loads a bundled page. CHROME_PATH picks the browser, CHROME_ARGS adds switches.
import {chromium} from 'playwright-core';import fs from 'fs';import * as esbuild from 'esbuild';
const guess=['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','C:/Program Files/Google/Chrome/Application/chrome.exe'];
export async function bundle(entry='film.js'){const r=await esbuild.build({entryPoints:['src/'+entry],bundle:true,write:false,format:'iife'});return r.outputFiles[0].text}
export async function open(code,quiet=/GPU stall|will no longer|glReadPixels/){
 const exe=process.env.CHROME_PATH||guess.find(p=>fs.existsSync(p));if(!exe)throw new Error('Chrome not found: set CHROME_PATH');
 const args=[...(process.getuid?.()===0?['--no-sandbox']:[]),...(process.env.CHROME_ARGS||'').split(' ').filter(Boolean)];
 const b=await chromium.launch({executablePath:exe,headless:true,args});const p=await b.newPage();const seen=new Set();
 p.on('pageerror',e=>console.log('ERR',e.stack));p.on('console',m=>{const t=m.text().slice(0,1200);if(quiet.test(t)||seen.has(t))return;seen.add(t);console.log('>',t)});
 await p.setContent('<canvas id=c></canvas>');await p.addScriptTag({content:code});await p.waitForFunction('window.ready',null,{timeout:300000});return{b,p}}
