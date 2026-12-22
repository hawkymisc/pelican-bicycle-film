// Final frames: node tools/render.mjs <worker name> [shot,shot,...]  ->  scenes/NN_name.mp4, one encoded file per shot.
// Several workers can run at once: each shot is claimed with a lock folder, and finished shots are skipped.
import fs from 'fs';import {spawn} from 'child_process';import {bundle,open} from './browser.mjs';
const w=process.argv[2]||'A';fs.mkdirSync('scenes',{recursive:true});const {b,p}=await open(await bundle());const S=await p.evaluate('window.shots');
const want=process.argv[3]?process.argv[3].split(',').map(x=>/^\d+$/.test(x)?+x:S.findIndex(s=>s.name===x)):S.map((_,i)=>i).sort((a,b)=>S[b].dur-S[a].dur);
if(want.some(k=>!S[k]))throw new Error('unknown shot; names: '+S.map(s=>s.name).join(' '));
for(const k of want){const s=S[k],n=Math.round(s.dur*30),f=`scenes/${String(k).padStart(2,'0')}_${s.name}`;if(fs.existsSync(f+'.mp4'))continue;try{fs.mkdirSync(`scenes/.lock${k}`)}catch{continue}const t0=Date.now();
 const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate','30','-i','-','-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,pad=1920:1080:0:138:black,format=yuv420p','-r','30','-c:v','libx264','-preset','medium','-crf','18','-profile:v','high','-g','60','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',f+'.tmp.mp4'],{stdio:['pipe','inherit','inherit']});
 for(let i=0;i<n;i++){const u=await p.evaluate(o=>window.shot(o),{s:k,t:i/30,q:.95});if(!ff.stdin.write(Buffer.from(u.slice(23),'base64')))await new Promise(r=>ff.stdin.once('drain',r));if(i%30==29)console.log(`${w} ${s.name} ${i+1}/${n} ${((Date.now()-t0)/(i+1)/1000).toFixed(2)}s/frame`)}
 ff.stdin.end();const c=await new Promise(r=>ff.on('close',r));if(c===0)fs.renameSync(f+'.tmp.mp4',f+'.mp4');fs.rmdirSync(`scenes/.lock${k}`);console.log(`${w} ${c===0?'done':'FAILED'} ${s.name} ${((Date.now()-t0)/60000).toFixed(1)}min`)}
await b.close();
