import test from 'node:test';
import assert from 'node:assert/strict';
import {seed,checks,stats,docState,deltaDays,deadlines,budget,applyMatch,periodEnd,invoiceKey,round} from '../dist/domain.mjs';
import {parseCSV,templateCSV} from '../dist/importer.mjs';
test('400 ore: atteso 7400, effettivo 7680, delta 280',()=>{
 const s=seed();const c=checks(s).find(x=>x.contractId==='c1'&&x.period==='2026-12');assert.deepEqual([c.expected,c.actual,c.delta,c.status],[7400,7680,280,'Scostamento']);assert.equal(round(c.deltaPct),3.78);
});
test('Canone: raggruppamento per mese, differenza 150 euro',()=>{
 const s=seed();const c=checks(s).find(x=>x.contractId==='c3'&&x.period==='2026-12');assert.equal(c.expected,1950);assert.equal(c.actual,2100);assert.equal(c.delta,150);
});
test('KPI dicembre: tre scostamenti positivi, non verificabili distinti, copertura riconciliata',()=>{
 const s=seed();let k=stats(s,'2026-12');assert.equal(k.possible,480);assert.equal(k.invoices,9);assert.equal(k.checked,8);assert.equal(k.complete,8);assert.equal(k.unverifiable,1);assert.equal(k.total-k.covered,320);
 assert.ok(k.coverage<=100&&k.coverage>=0)
});
test('Periodo e unità non confrontabili non producono approvazione',()=>{
 const s=seed();let invoice=s.invoices[0];invoice.lines[0].pStart='';assert.equal(checks(s).find(x=>x.invoiceId===invoice.id).status,'Non verificabile');invoice.lines[0].pStart='2026-07-01';invoice.lines[0].unit='kg';assert.equal(checks(s).find(x=>x.invoiceId===invoice.id).reason,'Unità di misura non confrontabili');
});
test('Snapshot regola storica resta applicabile dopo aggiornamento',()=>{let s=seed(),inv=s.invoices.find(x=>x.number==='FT-0041'),line=inv.lines[0],rule=s.contracts.find(c=>c.id===line.contractId);line.ruleSnapshot={...rule};rule.rate=999;rule.version++;let r=checks(s).find(r=>r.invoiceId===inv.id);assert.equal(r.expected,7400);assert.equal(r.version,1)});
test('Canone diviso su due fatture non duplicato',()=>{let s=seed();let i=s.invoices.find(x=>x.lines[0].contractId==='c3'&&x.date==='2026-12-31');i.lines[0].net=1000;let j=structuredClone(i);j.id='extra';j.number='FT-EX';j.lines[0].id='extra-1';j.lines[0].net=1100;s.invoices.push(j);let r=checks(s).find(r=>r.contractId==='c3'&&r.period==='2026-12');assert.equal(r.actual,2100);assert.equal(r.expected,1950);assert.equal(r.invoiceIds.length,2)});
test('Nota credito non inclusa nella spesa eleggibile e non accertata automaticamente',()=>{let s=seed(),b=stats(s,'2026-12').total;s.invoices.push({id:'cred',supplierId:'s1',number:'NC',type:'TD04',currency:'EUR',date:'2026-12-31',site:'Milano',lines:[{id:'cl',net:-280,contractId:'c1'}]});assert.equal(stats(s,'2026-12').total,b);assert.equal(checks(s).find(x=>x.invoiceId==='cred').status,'Non verificabile')});
test('CSV virgola decimale e mapping univoco',()=>{let s=seed(),r=parseCSV(templateCSV,s,'demo.csv')[0];assert.equal(r.supplierId,'s1');assert.equal(r.lines[0].net,7680);assert.equal(r.lines[0].contractId,'c1');assert.ok(r.lines[0].reconciled);assert.equal(r.key,invoiceKey(r));});
test('CSV non valido non produce fatture',()=>{assert.throws(()=>parseCSV('a;b\n1;2',seed(),'wrong.csv'),/Colonne mancanti/)});
test('Scadenze demo e budget',()=>{let s=seed();assert.equal(docState(s.docs.find(d=>d.id==='d2')),'Scaduto');assert.equal(docState(s.docs.find(d=>d.id==='d3')),'In scadenza');assert.equal(deltaDays('2027-01-15'),15);assert.ok(deadlines(s).length>0);assert.ok(budget(s,'2026-12')>0)});
test('Canone con seconda riga non verificabile: non produce esito affidabile',()=>{let s=seed();let i=s.invoices.find(x=>x.lines[0].contractId==='c3'&&x.date==='2026-12-31');i.lines.push({...i.lines[0],id:'bad-line',pStart:'',net:100});let r=checks(s).find(x=>x.key==='F:c3:2026-12');assert.equal(r.status,'Non verificabile')});
test('Esito precedente non resta confermato dopo modifica del calcolo',()=>{let s=seed();let r=checks(s).find(x=>x.contractId==='c1'&&x.period==='2026-12');s.issues[r.key]={signature:r.signature,status:'Errore confermato',confirmed:280,recovered:0};let i=s.invoices.find(i=>i.id===r.invoiceId);i.lines[0].net=7800;let n=checks(s).find(x=>x.key===r.key);assert.equal(n.issue.status,'Da verificare');assert.equal(n.issue.confirmed,0)});
