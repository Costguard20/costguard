import {test} from 'node:test';
import assert from 'node:assert/strict';
// Lightweight DOM stub: exercises all route templates with seeded demo data.
test('Render delle sezioni e navigazione senza browser',async()=>{
 const root={innerHTML:''},modal={innerHTML:''},toast={innerHTML:''};
 const nodes={'#root':root,'#modal':modal,'#toast':toast};
 const callbacks={};
 globalThis.document={querySelector:s=>nodes[s]||null,addEventListener:(name,fn)=>{callbacks[name]=fn}};
 globalThis.window={addEventListener:(name,fn)=>{callbacks[name]=fn},scrollTo(){}};
 globalThis.location={hash:'#home',pathname:'/'};
 let cache=new Map();
 globalThis.localStorage={getItem:k=>cache.get(k)||null,setItem:(k,v)=>cache.set(k,v)};
 globalThis.sessionStorage=globalThis.localStorage;
 await import('../dist/app.js');
 assert.match(root.innerHTML,/CostGuard/);
 for(const route of ['dashboard','suppliers','contracts','invoices','issues','docs','calendar','reviews','analytics','reports','settings']){
   globalThis.location.hash='#'+route;callbacks.hashchange();assert.match(root.innerHTML,/<h1>/,route)
 }
 // Login config not present: opening the dialog needs a form DOM; route render is tested here only.
});
