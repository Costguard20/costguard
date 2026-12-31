// Bundle development demo as a single portable HTML. Never includes cloud credentials.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,dirname,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url)),dist=resolve(here,'../dist');
const output=resolve(process.argv[2]||'CostGuard_D1.1_Preview.html');
const cache=new Map();
function source(file){
 if(basename(file)==='config.mjs')return 'export const config=Object.freeze({url:"",key:"",contactEnabled:false});';
 let src=readFileSync(file,'utf8');
 return src.replace(/from\s+(['"])(\.\/[^'"]+)\1/g,(m,q,name)=>'from "'+moduleUrl(resolve(dirname(file),name))+'"');
}
function moduleUrl(file){
 if(!cache.has(file))cache.set(file,'data:text/javascript;base64,'+Buffer.from(source(file),'utf8').toString('base64'));
 return cache.get(file);
}
let app=source(resolve(dist,'app.js')).replace('createCloudClient(config)','createCloudClient(config,{storage:null})').replace('costguard-v2-demo.3','costguard-d11-offline-preview.2');
let html=readFileSync(resolve(dist,'index.html'),'utf8'),css=readFileSync(resolve(dist,'styles.css'),'utf8');
html=html.replace('<link rel="stylesheet" href="styles.css">','<style>'+css+'</style>');
html=html.replace('<script type="module" src="app.js"></script>','<script type="module">\n'+app.replace(/<\/script/gi,'<\\/script')+'\n</script>');
html=html.replace('<title>CostGuard 2.0 | Controllo fornitori</title>','<title>CostGuard 2.0 | Anteprima D1.1 alpha.2 offline</title>');
writeFileSync(output,html,'utf8');console.log('Anteprima autonoma:',output,Buffer.byteLength(html),'byte');
