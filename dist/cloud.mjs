// All persistence requests carry the signed-in user's access token.
// Public key identifies the application, never grants privileged database access.
export class CloudError extends Error {
  constructor(message,status=0,code=''){super(message);this.status=status;this.code=code}
}
export const emptyWorkspace=(name,today=new Date().toISOString().slice(0,10))=>({
 version:2,mode:'workspace',org:name,asOf:today,suppliers:[],contracts:[],invoices:[],issues:{},docs:[],reviews:[],audit:[],rules:[]
});
export function createCloudClient(config,{fetcher=globalThis.fetch,storage=globalThis.sessionStorage,now=()=>Date.now()}={}){
 const base=config.url,key=config.key,sessionKey='costguard-session-v1';
 const configured=/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(base)&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(key);
 let session=null,refreshing=null;
 if(configured)try{const saved=JSON.parse(storage?.getItem(sessionKey)||'null');if(saved?.base===base&&typeof saved.access_token==='string'&&typeof saved.refresh_token==='string')session=saved}catch{}
 const store=s=>{session=s?{base,access_token:s.access_token,refresh_token:s.refresh_token,expires_at:s.expires_at||Math.floor(now()/1000)+(s.expires_in||3600),user:s.user}:null;try{if(session)storage?.setItem(sessionKey,JSON.stringify(session));else storage?.removeItem(sessionKey)}catch{}};
 async function raw(path,{method='GET',body,binary=false,token,contentType='application/json',response='json',headers={}}={}){
   if(!configured)throw new CloudError('Backend non configurato.');
   let res;try{res=await fetcher(base+path,{method,headers:{apikey:key,...(token?{Authorization:'Bearer '+token}:{}),...(body===undefined?{}:{'Content-Type':contentType}),...headers},body:body===undefined?undefined:binary?body:JSON.stringify(body),cache:'no-store'})}catch{throw new CloudError('Connessione non disponibile. Riprova.')}
   if(!res.ok){
     let data={};try{data=await res.json()}catch{}
     const code=data.code||data.error_code||'';
     if(code==='40001')throw new CloudError('Il workspace è cambiato in un’altra sessione.',409,code);
     if(res.status===401)throw new CloudError('Sessione non valida o scaduta.',401,code);
     if(res.status===403)throw new CloudError('Operazione non autorizzata.',403,code);
     if(res.status===429)throw new CloudError('Troppe richieste. Attendi prima di riprovare.',429,code);
     if(path.startsWith('/auth/'))throw new CloudError('Accesso non riuscito. Verifica credenziali, conferma email e impostazioni account.',res.status,code);
     throw new CloudError('Operazione non riuscita sul server.',res.status,code);
   }
   if(response==='blob')return res.blob();
   if(res.status===204)return null;
   const content=await res.text();return content?JSON.parse(content):null;
 }
 async function refresh(){
   if(!session)throw new CloudError('Accedi prima di continuare.',401);
   if(!refreshing)refreshing=(async()=>{try{const s=await raw('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:session.refresh_token}});store(s);return s.access_token}catch(err){if(err.status>=400&&err.status<500&&err.status!==429)store(null);throw err}finally{refreshing=null}})();
   return refreshing;
 }
 async function token(){if(!session)throw new CloudError('Accedi prima di continuare.',401);return session.expires_at<=Math.floor(now()/1000)+60?refresh():session.access_token}
 async function request(path,opts={}){return raw(path,{...opts,token:await token()})}
 const rpc=(name,body)=>request('/rest/v1/rpc/'+name,{method:'POST',body});
 const objectPath=(workspace,path)=>{if(!/^[0-9a-f-]{36}$/i.test(workspace)||!/^[a-zA-Z0-9._-]+$/.test(path)||path==='.'||path==='..')throw new CloudError('Percorso documento non valido.');return workspace+'/'+path}
 return {
 configured,hasSession:()=>!!session,
 async signIn(email,password){const s=await raw('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});store(s);return s.user},
 async signUp(email,password){const s=await raw('/auth/v1/signup',{method:'POST',body:{email,password}});if(s?.access_token)store(s);return !!s?.access_token},
 async signOut(){try{if(session)await request('/auth/v1/logout?scope=local',{method:'POST'})}finally{store(null)}},
 async user(){return request('/auth/v1/user')},
 async workspaces(){return request('/rest/v1/workspaces?select=id,name&order=created_at.asc')},
 async createWorkspace(name){return rpc('create_workspace',{p_name:name,p_state:emptyWorkspace(name)})},
 async loadWorkspace(id){const rows=await request('/rest/v1/workspace_state?select=workspace_id,revision,data&workspace_id=eq.'+encodeURIComponent(id));if(!rows?.length)throw new CloudError('Workspace non accessibile.',403);return rows[0]},
 async saveWorkspace(id,revision,data,action,entity){return rpc('save_workspace',{p_workspace:id,p_expected:revision,p_state:data,p_action:action,p_entity:entity})},
 async upload(workspace,path,file){return request('/storage/v1/object/costguard-documents/'+objectPath(workspace,path),{method:'POST',body:file,binary:true,contentType:file.type||'application/octet-stream',headers:{'x-upsert':'false'}})},
 async download(workspace,path){return request('/storage/v1/object/authenticated/costguard-documents/'+objectPath(workspace,path),{response:'blob'})}
 };
}
// Optimistic save queue: never automatically overwrite a newer revision.
export function createSaveQueue(client,workspace,revision,onStatus=()=>{}){
 let tail=Promise.resolve(),pending=0,blocked=null;
 return {
 push(data,action,entity){
   if(blocked)return Promise.resolve(false);
   const payload=JSON.parse(JSON.stringify(data));pending++;onStatus('saving',pending);
   tail=tail.then(async()=>{if(blocked)return false;try{revision=await client.saveWorkspace(workspace,revision,payload,action,entity);if(!Number.isSafeInteger(revision))throw new CloudError('Risposta revisione non valida.');return true}catch(err){blocked=err;return false}}).finally(()=>{pending--;onStatus(blocked?'error':pending?'saving':'saved',pending,blocked)});
   return tail;
 },
 settled:()=>tail,
 get blocked(){return blocked},
 get pending(){return pending},
 get revision(){return revision}
 };
}
