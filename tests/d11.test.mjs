import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,cp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {seed} from '../dist/domain.mjs';
import {emptyWorkspace} from '../dist/cloud.mjs';

const dist=fileURLToPath(new URL('../dist/',import.meta.url));
function dom(initial={},session={}){
 const root={innerHTML:''},modal={innerHTML:''},toast={innerHTML:''},quick={innerHTML:''};
 const nodes={'#root':root,'#modal':modal,'#toast':toast,'#quick-result':quick,'#modal-form':{addEventListener:(name,fn)=>{callbacks['modal-'+name]=fn},querySelector:()=>null}};
 const callbacks={};
 const store=map=>({getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)});
 const local=new Map(Object.entries(initial)),sess=new Map(Object.entries(session));
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:store(local)});
 Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:store(sess)});
 globalThis.document={querySelector:s=>nodes[s]||null,addEventListener:(name,fn)=>{callbacks[name]=fn}};
 globalThis.window={addEventListener:(name,fn)=>{callbacks[name]=fn},scrollTo(){}};
 globalThis.location={hash:'#home',pathname:'/',protocol:'file:',hostname:''};
 return {root,modal,toast,quick,callbacks,local,sess,route(name){globalThis.location.hash='#'+name;callbacks.hashchange()},click(act,id=''){const b={dataset:{act,id}};callbacks.click({target:{closest:()=>b},preventDefault(){}})}};
}
async function isolated(config){
 const dir=await mkdtemp(join(tmpdir(),'cg-d11-'));
 await cp(dist,dir,{recursive:true});
 if(config)await writeFile(join(dir,'config.mjs'),'export const config='+JSON.stringify(config)+';');
 return {dir,load:()=>import(pathToFileURL(join(dir,'app.js')).href),cleanup:()=>rm(dir,{force:true,recursive:true})}
}
test('D1.1 landing, preview sintetica stabile, calcolatore e link funzionanti',async()=>{
 const v=seed();v.org='ORGANIZZAZIONE TEST NON PUBBLICA';v.suppliers[0].name='NOME TEST NON PUBBLICO';
 const env=dom({'costguard-v2-demo.3':JSON.stringify(v)});
 const mod=await isolated();
 try{
 await mod.load();
 assert.match(env.root.innerHTML,/Controlla ciò che paghi/);
 for(const id of ['funzioni','metodo','prova','prezzi','domande','ai','fiducia','conciliazione','vantaggi','per-chi','pilota','trasparenza'])assert.match(env.root.innerHTML,new RegExp('id="'+id+'"'));
 assert.match(env.root.innerHTML,/Prezzi indicativi, non acquistabili/);
 assert.match(env.root.innerHTML,/mode-current[^>]* aria-current="page"[^>]*>[\s\S]*?Homepage/);
 assert.match(env.root.innerHTML,/€25<span>\/mese/);
 assert.match(env.root.innerHTML,/€49<span>\/mese/);
 assert.match(env.root.innerHTML,/da €99<span>\/mese/);
 assert.equal((env.root.innerHTML.match(/Prova il piano/g)||[]).length,4);
 assert.equal((env.root.innerHTML.match(/class="faq-action"/g)||[]).length,10);
 assert.doesNotMatch(env.root.innerHTML,/alebas2584|gmail\.com/);
 assert.match(env.root.innerHTML,/Le funzioni AI sono previste/);
 assert.match(env.root.innerHTML,/Nessun verificatore esterno è oggi integrato/);
 assert.doesNotMatch(env.root.innerHTML,/NOME TEST NON PUBBLICO|ORGANIZZAZIONE TEST NON PUBBLICA/);
 assert.match(env.quick.innerHTML,/280,00/);
 env.callbacks.input({target:{dataset:{quick:'qty'},value:'100'}});
 assert.match(env.quick.innerHTML,/70,00/);
 env.click('contact','Business');
 assert.match(env.modal.innerHTML,/Piano Business/);
 assert.match(env.modal.innerHTML,/Simula invio/);
 assert.match(env.modal.innerHTML,/name="email"/);
 assert.doesNotMatch(env.modal.innerHTML,/alebas2584|gmail\.com/);
 const fixture=new Map([['intent','Business'],['name','Cliente Test'],['email','cliente@example.invalid'],['company','Test Srl'],['message','Prova'],['website',''],['consent','on']]);
 const oldFormData=globalThis.FormData;
 globalThis.FormData=class{get(k){return fixture.get(k)}};
 try{await env.callbacks['modal-submit']({preventDefault(){}})}finally{globalThis.FormData=oldFormData}
 assert.match(env.modal.innerHTML,/Nessun dato è stato inviato o salvato/);
 env.click('mode-demo');
 assert.match(env.root.innerHTML,/mode-current[^>]* aria-current="page"[^>]*>[\s\S]*?Demo/);
 assert.match(env.root.innerHTML,/Priorità operative/);
 assert.match(env.root.innerHTML,/Scostamenti da verificare/);
 assert.match(env.root.innerHTML,/data-act="issue"/);
 assert.doesNotMatch(env.root.innerHTML,/Inizia da qui/);
 env.route('reports');assert.match(env.root.innerHTML,/report-groups/);assert.match(env.root.innerHTML,/export-reviews/);
 env.route('analytics');assert.match(env.root.innerHTML,/advanced-panel/);assert.match(env.root.innerHTML,/id="roi-result"/);
 }finally{await mod.cleanup()}
});
test('D1.1 onboarding con sessione cloud simulata e workspace vuoto',async()=>{
 const cfg={url:'https://mock-test.supabase.co',key:'sb_publishable_fake'};
 const wd=emptyWorkspace('Pilot vuoto','2027-01-03');
 const wid='a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
 const env=dom({}, {'costguard-session-v1':JSON.stringify({base:cfg.url,access_token:'test-access',refresh_token:'test-refresh',expires_at:9999999999})});
 const oldFetch=globalThis.fetch;const paths=[];
 globalThis.fetch=async(url,opt)=>{
   assert.ok(url.startsWith(cfg.url));
   assert.equal(opt.headers.Authorization,'Bearer test-access');
   paths.push(url);
   let body;
   if(url.includes('/auth/v1/user'))body={id:'mock-user',email:'qa@example.invalid'};
   else if(url.includes('/workspaces?'))body=[{id:wid,name:wd.org}];
   else if(url.includes('/workspace_state?'))body=[{workspace_id:wid,revision:0,data:wd}];
   else throw new Error('Percorso inatteso');
   return new Response(JSON.stringify(body),{status:200,headers:{'Content-Type':'application/json'}});
 };
 const mod=await isolated(cfg);
 try{
 await mod.load();
 for(let i=0;i<30&&!env.root.innerHTML.includes('Pilot vuoto');i++)await delay(15);
 assert.equal(paths.length,3);
 assert.match(env.root.innerHTML,/Pilot vuoto/);
 assert.match(env.root.innerHTML,/mode-current[^>]* aria-current="page"[^>]*>[\s\S]*?Area privata/);
 assert.match(env.root.innerHTML,/Inizia da qui/);
 assert.match(env.root.innerHTML,/Aggiungi il primo fornitore/);
 assert.match(env.root.innerHTML,/Definisci una condizione/);
 assert.match(env.root.innerHTML,/Controlla una fattura/);
 assert.doesNotMatch(env.root.innerHTML,/Alfa Servizi|38\.239/);
 const local=JSON.parse(env.local.get('costguard-v2-demo.3'));
 assert.equal(local.org,'Impresa Demo S.r.l.');
 assert.notEqual(local.org,wd.org);
 env.route('contracts');assert.match(env.root.innerHTML,/Budget mensile teorico/);
 env.route('docs');assert.match(env.root.innerHTML,/Archivio privato di collaudo/);
 }finally{globalThis.fetch=oldFetch;await mod.cleanup()}
});
