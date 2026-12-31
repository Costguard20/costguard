import {test} from 'node:test';
import assert from 'node:assert/strict';
import {contactTopic,validateContact} from '../dist/contact.mjs';
import {gmailConfig} from '../scripts/gmail-config.mjs';
import {createContactHandler} from '../api/contact.mjs';
const valid={intent:'Business',name:'Cliente Test',email:'cliente@example.invalid',company:'Test Srl',message:'Vorrei una demo.',consent:true,website:''};
const env={CONTACT_ENABLED:'1',GMAIL_USER:'fixture.only@gmail.com',GMAIL_APP_PASSWORD:'aaaa bbbb cccc dddd',VERCEL_ENV:'preview'};
const req=(body=valid,origin='https://costguard.example.invalid')=>new Request('https://costguard.example.invalid/api/contact',{method:'POST',headers:{'Content-Type':'application/json',Origin:origin,'x-vercel-forwarded-for':'192.0.2.1'},body:JSON.stringify(body)});
test('validazione dei contatti e argomenti, nessun destinatario lato browser',()=>{
 assert.equal(contactTopic('AI'),'Pilota AI');assert.equal(contactTopic('Conciliation'),'Conciliazione degli scostamenti');
 assert.equal(validateContact(valid).topic,'Piano Business');
 for(const bad of [{...valid,consent:false},{...valid,email:'invalid'},{...valid,website:'robot'},{...valid,message:'x'.repeat(1201)},{...valid,intent:'__proto__'}])assert.throws(()=>validateContact(bad));
});
test('SMTP Gmail: configurazione obbligatoria e blocco produzione separato',()=>{
 assert.equal(gmailConfig({}),null);
 assert.equal(gmailConfig({...env,VERCEL_ENV:undefined}),null);
 assert.equal(gmailConfig({...env,GMAIL_APP_PASSWORD:'wrong'}),null);
 assert.equal(gmailConfig({...env,GMAIL_USER:'arbitrary@example.invalid'}),null);
 assert.equal(gmailConfig({...env,GMAIL_USER:'x@gmail.com\r\nBcc: other@mail.com'}),null);
 assert.equal(gmailConfig({...env,VERCEL_ENV:'production'}),null);
 assert.equal(gmailConfig({...env,VERCEL_ENV:'production',CONTACT_PUBLIC_ENABLED:'1'}).address,env.GMAIL_USER);
 assert.equal(gmailConfig(env).password,'aaaabbbbccccdddd');
});
test('relay di contatto fail closed, controllo origine, invio SMTP simulato, destinatario server-only, TLS e rate limit',async()=>{
 const sent=[];let closeCount=0;
 const createTransport=opt=>{
  assert.equal(opt.host,'smtp.gmail.com');assert.equal(opt.port,465);
  assert.equal(opt.secure,true);assert.equal(opt.tls.rejectUnauthorized,true);
  assert.equal(opt.auth.user,env.GMAIL_USER);assert.equal(opt.auth.pass,'aaaabbbbccccdddd');
  return {sendMail:async msg=>{sent.push(msg);return {accepted:[env.GMAIL_USER],rejected:[],messageId:'simulated'}},close(){closeCount++}}
 };
 const disabled=createContactHandler({env:{},createTransport});assert.equal((await disabled(req())).status,503);
 const prod=createContactHandler({env:{...env,VERCEL_ENV:'production'},createTransport});assert.equal((await prod(req())).status,503);
 const handler=createContactHandler({env,createTransport,now:()=>1000});
 assert.equal((await handler(req(valid,'https://other.invalid'))).status,403);
 assert.equal((await handler(req({...valid,website:'spam'}))).status,400);
 assert.equal(sent.length,0);
 const response=await handler(req({...valid,to:'malicious@example.invalid',from:'malicious@example.invalid'}));const result=await response.json();
 assert.equal(response.status,200);assert.equal(result.ok,true);
 assert.deepEqual(sent[0].to,[{address:env.GMAIL_USER}]);assert.equal(sent[0].from.address,env.GMAIL_USER);
 assert.deepEqual(sent[0].envelope.to,[env.GMAIL_USER]);assert.equal(sent[0].replyTo.address,valid.email);assert.match(sent[0].subject,/Piano Business/);
 assert.doesNotMatch(JSON.stringify(result),/fixture\.only|aaaabbbb/);
 for(let i=0;i<4;i++)assert.equal((await handler(req())).status,200);
 assert.equal((await handler(req())).status,429);assert.equal(closeCount,5);
 const failed=createContactHandler({env,createTransport:()=>({sendMail:async()=>{throw Error('failure')}})});
 assert.equal((await failed(req())).status,502);
 const rejected=createContactHandler({env,createTransport:()=>({sendMail:async()=>({accepted:[],rejected:[env.GMAIL_USER]})})});
 assert.equal((await rejected(req())).status,502);
});
