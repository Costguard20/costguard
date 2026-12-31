import {validateContact} from '../dist/contact.mjs';
import {contactConfig} from '../scripts/gmail-config.mjs';

// FormSubmit relay, disabled by default. Destination stays server-side.
// Requires deployment-level rate limiting and a reviewed privacy notice before public activation.
const reply=(status,message)=>Response.json({ok:status===200,message},{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const LIMIT=8192;
async function readJson(request){
 const reader=request.body?.getReader();
 if(!reader)throw Error('Richiesta non valida.');
 const chunks=[];let bytes=0;
 try{while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>LIMIT){await reader.cancel();throw Error('Richiesta troppo grande.')}chunks.push(value)}
 return JSON.parse(Buffer.concat(chunks).toString('utf8'));}finally{reader.releaseLock()}
}
export function createContactHandler({env=process.env,fetcher=globalThis.fetch,now=Date.now}={}){
 let windowStart=0,total=0;
 const perIP=new Map();
 return async function(request){
  if(request.method!=='POST')return reply(405,'Metodo non consentito.');
  const config=contactConfig(env);
  if(!config)return reply(503,'Il modulo non è ancora attivo. Riprova in seguito.');
  if(request.headers.get('origin')!==new URL(request.url).origin)return reply(403,'Richiesta non autorizzata.');
  if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||''))return reply(415,'Formato non valido.');
  if(Number(request.headers.get('content-length')||0)>LIMIT)return reply(413,'Richiesta troppo grande.');
  let lead;try{lead=validateContact(await readJson(request))}catch{return reply(400,'Controlla i campi, l’indirizzo email e la conferma di contatto.')}
  // Defense-in-depth per warm instance; not a distributed limiter.
  const t=now();
  if(!windowStart||t-windowStart>600000){windowStart=t;total=0;perIP.clear()}
  const ip=(request.headers.get('x-vercel-forwarded-for')||'unknown').split(',')[0].trim().slice(0,90);
  const count=perIP.get(ip)||0;
  if(count>=5||total>=25)return reply(429,'Troppe richieste. Riprova più tardi.');
  total++;perIP.set(ip,count+1);
  try{
   // Only the validated environment-configured destination is used, never a request parameter.
   const endpoint='https://formsubmit.co/ajax/'+config.destination;
   const response=await fetcher(endpoint,{
    method:'POST',
    headers:{'Content-Type':'application/json','Accept':'application/json','Referer':new URL(request.url).origin+'/'},
    body:JSON.stringify({
      _subject:'CostGuard | '+lead.topic+' — richiesta di contatto',
      _template:'table',
      name:lead.name,email:lead.email,
      Azienda:lead.company||'Non indicata',Interesse:lead.topic,
      message:lead.message||'Richiesta di informazioni',
      Ricontatto:'Richiesto dal visitatore'
    }),
    signal:AbortSignal.timeout(10500),redirect:'error'
   });
   // Do not expose upstream messages, addresses or tokens to browsers.
   // First-time activation and anti-spam responses are not confirmed deliveries.
   let result;try{result=await response.json()}catch{return reply(502,'Invio non confermato. Riprova più tardi.')}
   const upstreamMessage=typeof result?.message==='string'?result.message:'';
   if(/activat|confirm.{0,30}(?:form|email)|first.time|captcha|pending/i.test(upstreamMessage))
     return reply(503,'Modulo in attesa di attivazione o verifica. Riprova più tardi.');
   if(!response.ok||(result?.success!==true&&result?.success!=='true'))return reply(502,'Invio non confermato. Riprova più tardi.');
   return reply(200,'Richiesta accettata per l’invio. Grazie per averci contattato.');
  }catch{return reply(502,'Invio non riuscito. Riprova più tardi.')}

 };
}
const handler=createContactHandler();
export default {fetch:handler};
