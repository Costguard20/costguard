import {validateContact} from '../dist/contact.mjs';

// Minimal relay, disabled by default. Recipient and sending credentials stay server-side.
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
  if(env.CONTACT_ENABLED!=='1'||!env.CONTACT_TO_EMAIL||!env.CONTACT_FROM_EMAIL||!env.RESEND_API_KEY)return reply(503,'Il modulo non è ancora attivo. Riprova in seguito.');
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
   const response=await fetcher('https://api.resend.com/emails',{
    method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},
    body:JSON.stringify({from:env.CONTACT_FROM_EMAIL,to:[env.CONTACT_TO_EMAIL],reply_to:lead.email,
      subject:'CostGuard | '+lead.topic+' — richiesta di contatto',
      text:['Nuova richiesta dal sito CostGuard','Argomento: '+lead.topic,'Nome: '+lead.name,'Azienda: '+(lead.company||'Non indicata'),'Email: '+lead.email,'','Messaggio: ',lead.message||'Richiesta di informazioni'].join('\n')}),
    signal:AbortSignal.timeout(10000)
   });
   if(!response.ok)return reply(502,'Invio non riuscito. Riprova più tardi.');
   const result=await response.json();
   if(!result.id)return reply(502,'Invio non confermato. Riprova più tardi.');
   return reply(200,'Richiesta accettata per l’invio. Grazie per averci contattato.');
  }catch{return reply(502,'Invio non riuscito. Riprova più tardi.')}
 };
}
const handler=createContactHandler();
export default {fetch:handler};
