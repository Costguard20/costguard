import {test} from 'node:test';
import assert from 'node:assert/strict';
import {contactTopic,validateContact} from '../dist/contact.mjs';
import {contactConfig} from '../scripts/gmail-config.mjs';
import {createContactHandler} from '../api/contact.mjs';
const valid={intent:'Business',name:'Cliente Test',email:'cliente@example.invalid',company:'Test Srl',message:'Vorrei una demo.',consent:true,website:''};
const env={CONTACT_ENABLED:'1',FORMSUBMIT_DESTINATION:'fixture.only@gmail.com',VERCEL_ENV:'preview'};
const req=(body=valid,origin='https://costguard.example.invalid')=>new Request('https://costguard.example.invalid/api/contact',{method:'POST',headers:{'Content-Type':'application/json',Origin:origin,'x-vercel-forwarded-for':'192.0.2.1'},body:JSON.stringify(body)});
test('validazione dei contatti e argomenti, nessun destinatario lato browser',()=>{
 assert.equal(contactTopic('AI'),'Pilota AI');assert.equal(contactTopic('Conciliation'),'Conciliazione degli scostamenti');
 assert.equal(validateContact(valid).topic,'Piano Business');
 for(const bad of [{...valid,consent:false},{...valid,email:'invalid'},{...valid,website:'robot'},{...valid,message:'x'.repeat(1201)},{...valid,intent:'__proto__'}])assert.throws(()=>validateContact(bad));
});
test('FormSubmit: configurazione obbligatoria, destinatario o token e blocco produzione separato',()=>{
 assert.equal(contactConfig({}),null);
 assert.equal(contactConfig({...env,VERCEL_ENV:undefined}),null);
 for(const destination of ['','https://bad.invalid','../bad','fixture.only@gmail.com?x=1','x@gmail.com\r\nBcc: other@mail.com'])assert.equal(contactConfig({...env,FORMSUBMIT_DESTINATION:destination}),null);
 assert.equal(contactConfig({...env,VERCEL_ENV:'production'}),null);
 assert.equal(contactConfig({...env,VERCEL_ENV:'production',CONTACT_PUBLIC_ENABLED:'1'}).destination,env.FORMSUBMIT_DESTINATION);
 assert.equal(contactConfig({...env,FORMSUBMIT_DESTINATION:'opaque-test-token-123456'}).destination,'opaque-test-token-123456');
});
test('relay fail closed, controllo origine, invio simulato, destinatario server-only, attivazione e rate limit',async()=>{
 const sent=[];
 const fetcher=async(url,opt)=>{
   assert.equal(url,'https://formsubmit.co/ajax/fixture.only@gmail.com');
   assert.equal(opt.redirect,'error');assert.equal(opt.headers.Accept,'application/json');
   sent.push(JSON.parse(opt.body));return Response.json({success:'true',message:'The form was submitted successfully.'})
 };
 const disabled=createContactHandler({env:{},fetcher});assert.equal((await disabled(req())).status,503);
 const prod=createContactHandler({env:{...env,VERCEL_ENV:'production'},fetcher});assert.equal((await prod(req())).status,503);
 const handler=createContactHandler({env,fetcher,now:()=>1000});
 assert.equal((await handler(req(valid,'https://other.invalid'))).status,403);
 assert.equal((await handler(req({...valid,website:'spam'}))).status,400);
 assert.equal(sent.length,0);
 const response=await handler(req({...valid,to:'malicious@example.invalid',_cc:'malicious@example.invalid'}));const result=await response.json();
 assert.equal(response.status,200);assert.equal(result.ok,true);
 assert.equal(sent[0].email,valid.email);assert.match(sent[0]._subject,/Piano Business/);
 assert.equal(sent[0]._cc,undefined);assert.equal(sent[0].to,undefined);assert.equal(sent[0]._captcha,undefined);
 assert.doesNotMatch(JSON.stringify(result),/fixture\.only/);
 for(let i=0;i<4;i++)assert.equal((await handler(req())).status,200);
 assert.equal((await handler(req())).status,429);
 for(const result of [
   {success:false,message:'Upstream failure'}, {success:'false',message:'Upstream failure'}, {success:null},
   {success:'true',message:'First Time Setup! Confirm your email to activate the form.'},
   {success:true,message:'reCAPTCHA verification required'}
 ]){
  const failed=createContactHandler({env,fetcher:async()=>Response.json(result)});
  assert.notEqual((await failed(req())).status,200);
 }
 const rejected=createContactHandler({env,fetcher:async()=>new Response('<html>Verification</html>')});
 assert.equal((await rejected(req())).status,502);
});
