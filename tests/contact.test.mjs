import {test} from 'node:test';
import assert from 'node:assert/strict';
import {contactTopic,validateContact} from '../dist/contact.mjs';
import {createContactHandler} from '../api/contact.mjs';
const valid={intent:'Business',name:'Cliente Test',email:'cliente@example.invalid',company:'Test Srl',message:'Vorrei una demo.',consent:true,website:''};
const env={CONTACT_ENABLED:'1',CONTACT_TO_EMAIL:'owner@example.invalid',CONTACT_FROM_EMAIL:'CostGuard <sender@example.invalid>',RESEND_API_KEY:'test-no-real-key'};
const req=(body=valid,origin='https://costguard.example.invalid')=>new Request('https://costguard.example.invalid/api/contact',{method:'POST',headers:{'Content-Type':'application/json',Origin:origin,'x-vercel-forwarded-for':'192.0.2.1'},body:JSON.stringify(body)});
test('validazione dei contatti e argomenti, nessun destinatario lato browser',()=>{
 assert.equal(contactTopic('AI'),'Pilota AI');assert.equal(contactTopic('Conciliation'),'Conciliazione degli scostamenti');
 assert.equal(validateContact(valid).topic,'Piano Business');
 for(const bad of [{...valid,consent:false},{...valid,email:'invalid'},{...valid,website:'robot'},{...valid,message:'x'.repeat(1201)},{...valid,intent:'__proto__'}])assert.throws(()=>validateContact(bad));
});
test('relay di contatto fail closed, controllo origine, invio simulato, destinatario server-only e rate limit',async()=>{
 let sent=[];
 const fetcher=async(url,opt)=>{assert.equal(url,'https://api.resend.com/emails');assert.equal(opt.headers.Authorization,'Bearer test-no-real-key');sent.push(JSON.parse(opt.body));return Response.json({id:'simulated'})};
 const disabled=createContactHandler({env:{},fetcher});assert.equal((await disabled(req())).status,503);
 const handler=createContactHandler({env,fetcher,now:()=>1000});
 assert.equal((await handler(req(valid,'https://other.invalid'))).status,403);
 assert.equal((await handler(req({...valid,website:'spam'}))).status,400);
 assert.equal(sent.length,0);
 const response=await handler(req());const result=await response.json();
 assert.equal(response.status,200);assert.equal(result.ok,true);
 assert.equal(sent[0].to[0],env.CONTACT_TO_EMAIL);assert.equal(sent[0].reply_to,valid.email);assert.match(sent[0].subject,/Piano Business/);
 assert.doesNotMatch(JSON.stringify(result),/owner@example|test-no-real-key/);
 for(let i=0;i<4;i++)assert.equal((await handler(req())).status,200);
 assert.equal((await handler(req())).status,429);
 const failed=createContactHandler({env,fetcher:async()=>new Response('error',{status:500})});assert.equal((await failed(req())).status,502);
});
