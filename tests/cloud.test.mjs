import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCloudClient,createSaveQueue,emptyWorkspace} from '../dist/cloud.mjs';
const config={url:'https://mock-test.supabase.co',key:'sb_publishable_fake'};
const session={access_token:'access',refresh_token:'refresh',expires_at:9999999999,user:{id:'user'}};
const response=(body,status=200)=>new Response(body===null?null:JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
test('Workspace iniziale separato dal dataset demo',()=>{let s=emptyWorkspace('Pilot','2027-01-01');assert.equal(s.org,'Pilot');for(const k of ['suppliers','contracts','invoices','docs','reviews','rules','audit'])assert.deepEqual(s[k],[]);assert.deepEqual(s.issues,{})});
test('Configurazione mancante o chiave segreta non attivano il backend',async()=>{for(const cfg of [{url:'',key:''},{...config,key:'sb_secret_fake'},{...config,url:'http://mock-test.supabase.co'}]){let c=createCloudClient(cfg,{fetcher:()=>assert.fail('Nessuna rete'),storage:null});assert.equal(c.configured,false);await assert.rejects(c.signIn('a','b'))}});
test('Accesso, creazione e caricamento con token utente e chiave pubblicabile',async()=>{
 const seen=[],wid='a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
 const c=createCloudClient(config,{storage:null,fetcher:async(url,opt)=>{seen.push({url,opt});if(url.includes('token'))return response(session);if(url.includes('create_workspace'))return response(wid);return response([{workspace_id:wid,revision:0,data:emptyWorkspace('A')}]);}});
 await assert.rejects(c.workspaces(),{status:401});
 await c.signIn('a@example.invalid','password');assert.equal(await c.createWorkspace('A'),wid);
 assert.equal((await c.loadWorkspace(wid)).revision,0);assert.equal(seen[0].opt.headers.Authorization,undefined);assert.equal(seen[1].opt.headers.Authorization,'Bearer access');assert.equal(seen[1].opt.headers.apikey,config.key);assert.deepEqual(JSON.parse(seen[1].opt.body).p_state.invoices,[]);
});
test('Refresh della sessione quando scade',async()=>{
 let seen=[];let c=createCloudClient(config,{storage:null,now:()=>200000,fetcher:async(url,opt)=>{seen.push({url,opt});if(url.includes('grant_type=password'))return response({...session,expires_at:201});if(url.includes('grant_type=refresh_token'))return response({...session,access_token:'new',expires_at:1000});return response([])}});
 await c.signIn('a','b');await c.workspaces();assert.ok(seen[1].url.includes('grant_type=refresh_token'));assert.equal(seen[2].opt.headers.Authorization,'Bearer new');
});
test('Blocco conflitto revisione restituito dal server',async()=>{
 const c=createCloudClient(config,{storage:null,fetcher:async(url)=>url.includes('token')?response(session):response({code:'40001'},409)});
 await c.signIn('a','b');await assert.rejects(c.saveWorkspace('wid',0,emptyWorkspace('Test'),'action','entity'),{status:409,code:'40001'});
});
test('Coda salvataggi serializza snapshot e incrementa revisioni',async()=>{
 let calls=[];let q=createSaveQueue({async saveWorkspace(id,rev,data){calls.push([rev,data.org]);return rev+1}},'wid',0);
 let s=emptyWorkspace('A');let a=q.push(s,'update','');s.org='B';let b=q.push(s,'update','');assert.equal(await a,true);assert.equal(await b,true);assert.deepEqual(calls,[[0,'A'],[1,'B']]);assert.equal(q.revision,2);
});
test('Coda bloccata su errore, nessuna sovrascrittura automatica',async()=>{
 let count=0;let q=createSaveQueue({async saveWorkspace(){count++;throw Error('conflict')}},'wid',0);let a=q.push(emptyWorkspace('A'),'',''),b=q.push(emptyWorkspace('B'),'','');assert.equal(await a,false);assert.equal(await b,false);assert.equal(await q.push(emptyWorkspace('C'),'',''),false);assert.equal(count,1);assert.ok(q.blocked);
});
test('Storage: un percorso arbitrario non viene inviato',async()=>{
 const c=createCloudClient(config,{storage:null,fetcher:()=>assert.fail('Nessun invio')});await assert.rejects(c.download('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11','../other'),/Percorso/);
});
