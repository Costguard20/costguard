import {validateContact} from '../dist/contact.mjs';
import {gmailConfig} from '../scripts/gmail-config.mjs';
import nodemailer from 'nodemailer';

// Gmail SMTP relay, disabled by default. Recipient and sending credentials stay server-side.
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
export function createContactHandler({env=process.env,createTransport=options=>nodemailer.createTransport(options),now=Date.now}={}){
 let windowStart=0,total=0;
 const perIP=new Map();
 return async function(request){
  if(request.method!=='POST')return reply(405,'Metodo non consentito.');
  const config=gmailConfig(env);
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
  let transport;
  try{
   transport=createTransport({
    host:'smtp.gmail.com',port:465,secure:true,
    auth:{user:config.address,pass:config.password},
    tls:{minVersion:'TLSv1.2',rejectUnauthorized:true},
    pool:false,connectionTimeout:5000,greetingTimeout:4000,socketTimeout:9000,
    disableFileAccess:true,disableUrlAccess:true,logger:false,debug:false
   });
   // The authenticated mailbox is both the sole sender and the sole recipient.
   // The visitor's email is Reply-To only; neither To nor From come from the request.
   const result=await transport.sendMail({
    from:{name:'CostGuard',address:config.address},
    to:[{address:config.address}],replyTo:{address:lead.email},
    envelope:{from:config.address,to:[config.address]},
    subject:'CostGuard | '+lead.topic+' — richiesta di contatto',
    text:['Nuova richiesta dal sito CostGuard','Argomento: '+lead.topic,'Nome: '+lead.name,'Azienda: '+(lead.company||'Non indicata'),'Email: '+lead.email,'','Messaggio: ',lead.message||'Richiesta di informazioni'].join('\n'),
    disableFileAccess:true,disableUrlAccess:true
   });
   if(!Array.isArray(result?.accepted)||!result.accepted.some(x=>String(x).toLowerCase()===config.address.toLowerCase())||result.rejected?.length)return reply(502,'Invio non confermato. Riprova più tardi.');
   return reply(200,'Richiesta accettata per l’invio. Grazie per averci contattato.');
  }catch{return reply(502,'Invio non riuscito. Riprova più tardi.')}
  finally{try{transport?.close()}catch{}}

 };
}
const handler=createContactHandler();
export default {fetch:handler};
