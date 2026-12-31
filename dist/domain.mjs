export const ASOF='2026-12-31';
export const months=['2026-07','2026-08','2026-09','2026-10','2026-11','2026-12'];
export const sites=['Milano','Varese','Como','Torino','Tutte le sedi'];
export const categories=['Pulizie','Manutenzione','Portierato','Noleggi','Servizi IT','Logistica','Energia','Altro'];
export const id=()=>globalThis.crypto?.randomUUID?.()||'cg-'+Date.now()+'-'+Math.random().toString(36).slice(2);
export const money=n=>new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR'}).format(Number(n)||0);
export const integer=n=>new Intl.NumberFormat('it-IT',{maximumFractionDigits:0}).format(Number(n)||0);
export const pct=n=>Number.isFinite(n)?n.toLocaleString('it-IT',{minimumFractionDigits:1,maximumFractionDigits:1})+'%':'N/D';
export const round=n=>Math.round((Number(n)+Number.EPSILON)*100)/100;
export const deltaDays=(a,b=ASOF)=>Math.round((Date.parse(a+'T00:00:00Z')-Date.parse(b+'T00:00:00Z'))/86400000);
export const dateLabel=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s??'').slice(0,10))?String(s).slice(0,10).split('-').reverse().join('/'):'—';
export const monthLabel=m=>m==='all'?'Tutti i periodi':new Date(m+'-01T10:00:00Z').toLocaleDateString('it-IT',{month:'short',year:'numeric',timeZone:'UTC'});
export const periodEnd=m=>new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7),0)).toISOString().slice(0,10);
export const sum=(arr,fn=x=>x)=>round(arr.reduce((a,x)=>a+(Number(fn(x))||0),0));
export const norm=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
export const normalizeUnit=s=>({'ore':'h','ora':'h','h':'h','hr':'h','pz':'pz','pezzi':'pz','colli':'colli','mese':'mese','mesi':'mese','km':'km'}[norm(s)]||norm(s));
export function validDate(s){return /^\d{4}-\d{2}-\d{2}$/.test(s||'')&&!Number.isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s}
export function seed(){
 const suppliers=[
 ['s1','Alfa Servizi S.r.l.','Pulizie','PUL','Milano','Referente amministrativo'],
 ['s2','Nord Facility S.r.l.','Manutenzione','MAN','Varese','Ufficio tecnico'],
 ['s3','Sicura Presidi S.r.l.','Portierato','POR','Como','Responsabile operativo'],
 ['s4','Mobilità Noleggi S.r.l.','Noleggi','NOL','Torino','Amministrazione'],
 ['s5','Digital Work S.r.l.','Servizi IT','IT','Tutte le sedi','Service desk'],
 ['s6','FastMove Logistica S.r.l.','Logistica','LOG','Varese','Ufficio operativo'],
 ['s7','Energia Mercati S.r.l.','Energia','ENE','Tutte le sedi','Assistenza clienti']
 ].map(([id,name,category,code,site,contact])=>({id,name,category,code,site,contact,vat:'',active:true,notes:'Anagrafica sintetica per la demo.'}));
 const contracts=[
 ['c1','s1','CG-PUL-01','Pulizie ordinarie Milano','Milano','unit','h',18.5,400,1,'2027-01-31'],
 ['c2','s1','CG-PUL-02','Pulizie ordinarie Varese','Varese','unit','h',18.5,260,1,'2027-06-30'],
 ['c3','s2','CG-MAN-01','Manutenzione impianti','Varese','fixed','mese',1950,1,1,'2027-03-31'],
 ['c4','s3','CG-POR-01','Presidio reception','Como','unit','h',19.58,288,2,'2027-12-31'],
 ['c5','s4','CG-NOL-01','Noleggio mezzi','Torino','fixed','mese',1250,1,1,'2027-02-28'],
 ['c6','s5','CG-IT-01','Canone assistenza software','Tutte le sedi','fixed','mese',890,1,1,'2027-01-15'],
 ['c7','s6','CG-LOG-01','Movimentazione merci','Varese','unit','colli',0.38,24000,3,'2027-05-31'],
 ['c8','s7','CG-ENE-01','Fornitura energia','Tutte le sedi','unit','MWh',145,44,5,'2027-09-30']
 ].map(([id,supplierId,ref,title,site,mode,unit,rate,plannedQty,tolerance,end])=>({id,supplierId,ref,title,site,mode,unit,rate,plannedQty,tolerance,tolerancePct:0,version:1,start:'2026-01-01',end,active:true,notes:'Regola confermata nella fixture sintetica; valori netti IVA.'}));
 const invoices=[];let n=1;
 months.forEach((m,mi)=>{contracts.forEach((c,j)=>{
  let qty=c.mode==='fixed'?1:Math.round(c.plannedQty*(1+([-.045,.018,-.015,.035,.01,0][mi]))),rate=c.rate;
  if(mi===5&&c.id==='c1'){qty=400;rate=19.2}
  if(mi===5&&c.id==='c3')rate=2100;
  if(mi===5&&c.id==='c5')rate=1300;
  if(mi===4&&c.id==='c7')rate=.39;
  if(mi===3&&c.id==='c4')rate=20.1;
  if(mi===2&&c.id==='c5')rate=1300;
  if(mi===1&&c.id==='c2')rate=18.7;
  if(mi===0&&c.id==='c3')rate=1910;
  const invId='i'+n, lineId=invId+'-1';
  invoices.push({id:invId,supplierId:c.supplierId,supplierName:'',number:'FT-'+String(n).padStart(4,'0'),type:'TD01',date:periodEnd(m),currency:'EUR',source:'Fixture sintetica',site:c.site,lines:[{id:lineId,description:c.title,quantity:qty,unit:c.unit,unitPrice:rate,net:round(qty*rate),pStart:m+'-01',pEnd:periodEnd(m),contractId:c.id,ref:c.ref,reconciled:true}],key:c.supplierId+'|TD01|FT-'+String(n).padStart(4,'0')+'|'+periodEnd(m)+'|0'}); n++;
 });});
 invoices.push({id:'i-extra',supplierId:'s2',number:'FT-1099',type:'TD01',date:'2026-12-28',currency:'EUR',source:'Fixture sintetica',site:'Varese',key:'s2|TD01|FT-1099|2026-12-28|0',lines:[{id:'i-extra-1',description:'Intervento straordinario – materiali',quantity:1,unit:'pz',unitPrice:320,net:320,pStart:'',pEnd:'',contractId:'',reconciled:true,ref:''}]});
 const issues={};
 // Historical decisions / recoveries correspond to fixture checks.
 issues['F:c5:2026-09']={status:'Rettificata',confirmed:50,recovered:50,owner:'Amministrazione',notes:'Nota di credito dimostrativa registrata.',updated:'2026-10-12'};
 const oct=invoices.find(v=>v.date==='2026-10-31'&&v.lines[0].contractId==='c4');issues['L:'+oct.lines[0].id]={status:'Giustificata',confirmed:0,recovered:0,owner:'Controller',notes:'Maggiorazione autorizzata per un evento.',updated:'2026-11-03'};
 const nov=invoices.find(v=>v.date==='2026-11-30'&&v.lines[0].contractId==='c7');issues['L:'+nov.lines[0].id]={status:'Errore confermato',confirmed:nov.lines[0].net-round(nov.lines[0].quantity*.38),recovered:0,owner:'Controller',notes:'Richiesta nota di credito.',updated:'2026-12-07'};
 const docs=[
 ['d1','s1','DURC','DURC_Alfa_demo.pdf','2026-10-01','2027-01-29','Verificato','Verifica formale su dati sintetici.'],
 ['d2','s1','DURF','DURF_Alfa_demo.pdf','2026-08-20','2026-12-20','Da verificare','Scadenza superata. Verificare applicabilità.'],
 ['d3','s1','Polizza RCT/RCO','RCT_Alfa_demo.pdf','2026-01-15','2027-01-15','Verificato','Massimale da confrontare col contratto.'],
 ['d4','s1','Visura camerale','Visura_Alfa_demo.pdf','2026-10-05','','Presente','Metadati dimostrativi.'],
 ['d5','s1','Contratto','Contratto_Alfa_demo.pdf','2026-01-01','2027-01-31','Verificato','Versione economica confermata.'],
 ['d6','s1','Dichiarazione integrativa','','','','Mancante','Richiesta secondo checklist interna dimostrativa.'],
 ['d7','s2','DURC','DURC_Nord_demo.pdf','2026-09-08','2027-01-06','Presente','Da aggiornare.'],
 ['d8','s2','Polizza RCT/RCO','RCT_Nord_demo.pdf','2026-05-01','2027-05-01','Presente',''],
 ['d9','s3','DURC','DURC_Sicura_demo.pdf','2026-10-15','2027-02-12','Verificato',''],
 ['d10','s3','Documentazione integrativa','','','','Mancante',''],
 ['d11','s4','Polizza','Polizza_Noleggi_demo.pdf','2026-02-28','2027-02-28','Presente',''],
 ['d12','s5','Contratto','SLA_demo.pdf','2026-01-01','2027-01-15','Verificato',''],
 ['d13','s6','DURC','DURC_Logistica_demo.pdf','2026-08-10','2026-12-08','Da verificare',''],
 ['d14','s6','Visura camerale','Visura_Logistica_demo.pdf','2026-11-01','','Presente','']
 ].map(([id,supplierId,type,fileName,issued,expiry,status,notes])=>({id,supplierId,type,fileName,issued,expiry,status,notes,version:1}));
 const reviews=[{id:'r1',supplierId:'s1',kind:'Controllo documentale',title:'Riesame DURF e polizza',due:'2027-01-08',owner:'Referente documentale',status:'Da assegnare',notes:'Perimetro: completezza e scadenze. Applicabilità da verificare.'},{id:'r2',supplierId:'s3',kind:'Congruità tariffa',title:'Analisi rinnovo servizio',due:'2027-01-12',owner:'Controller',status:'In corso',notes:'Costo teorico, ipotesi e scostamenti.'},{id:'r3',supplierId:'s2',kind:'Anomalia economica',title:'Chiarimento canone manutenzione',due:'2027-01-05',owner:'Amministrazione',status:'Da assegnare',notes:'Richiedere giustificazione al fornitore.'}];
 const state={version:2,suppliers,contracts,invoices,issues,docs,reviews,audit:[{date:'2026-12-31',action:'Dataset dimostrativo inizializzato',entity:'CostGuard 2.0'}],rules:[],org:'Impresa Demo S.r.l.',asOf:ASOF};for(const r of checks(state)){if(issues[r.key])issues[r.key].signature=r.signature}return state;
}
export function reconcileLine(l){return l.reconciled!==false && Number.isFinite(l.net)}
export function checks(state){
 const results=[], groups=new Map(), invalidFixed=new Set();
 for(const inv of state.invoices){
  for(const l of inv.lines){
   const c=l.ruleSnapshot||state.contracts.find(x=>x.id===l.contractId);
   const basic={key:'L:'+l.id,invoiceId:inv.id,invoiceIds:[inv.id],lineIds:[l.id],line:l,supplierId:inv.supplierId,contractId:c?.id||'',title:l.description,site:c?.site||inv.site||'Non allocata',period:(l.pStart||inv.date||'').slice(0,7),actual:Number.isFinite(l.net)?round(l.net):null,expected:null,delta:null,tolerance:null,version:c?.version||null,quantity:l.quantity,rate:c?.rate,unit:c?.unit||l.unit,reason:'',status:'Non verificabile'};
   const fail=reason=>{results.push({...basic,reason});if(c?.mode==='fixed'&&basic.period&&inv.type!=='TD04'&&(basic.actual??0)>=0)invalidFixed.add('F:'+c.id+':'+basic.period+(c.version>1?':v'+c.version:''))};
   if(inv.type==='TD04'||(basic.actual??0)<0){fail('Nota di credito / importo negativo: allocazione separata');continue}
   if(inv.currency!=='EUR'){fail('Valuta non EUR');continue}
   if(!c||inv.supplierId!==c.supplierId){fail('Associazione al contratto mancante o non coerente');continue}
   if(!validDate(l.pStart)||!validDate(l.pEnd)||l.pStart>l.pEnd){fail('Periodo di competenza mancante o non valido');continue}
   if(l.pStart<c.start||l.pEnd>c.end){fail('Periodo fuori validità della versione contrattuale');continue}
   if(l.pStart.slice(0,7)!==l.pEnd.slice(0,7)){fail('Periodo multiplo: ripartizione non configurata');continue}
   if(normalizeUnit(l.unit)!==normalizeUnit(c.unit)){fail('Unità di misura non confrontabili');continue}
   if(inv.site&&inv.site!=='Non allocata'&&inv.site!==c.site){fail('Sede diversa dalla regola contrattuale');continue}
   if(!reconcileLine(l)){fail('Totale riga non riconciliato');continue}
   if(!Number.isFinite(c.rate)||c.rate<0){fail('Tariffa non valida');continue}
   if(c.mode==='fixed'){
    if(l.pStart!==basic.period+'-01'||l.pEnd!==periodEnd(basic.period)){fail('Canone: mese completo non confermato');continue}
    const k='F:'+c.id+':'+basic.period+(c.version>1?':v'+c.version:'');
    if(!groups.has(k))groups.set(k,{...basic,key:k,title:c.title,invoiceIds:[],lineIds:[],actual:0,quantity:1,rule:c});
    let g=groups.get(k);g.actual=round(g.actual+basic.actual);g.invoiceIds.push(inv.id);g.lineIds.push(l.id);continue
   }
   if(!Number.isFinite(l.quantity)||l.quantity<=0){fail('Quantità assente o non positiva');continue}
   results.push(finish(basic,round(l.quantity*c.rate),c));
  }
 }
 for(const g of groups.values()){const c=g.rule||state.contracts.find(x=>x.id===g.contractId);results.push(invalidFixed.has(g.key)?{...g,status:'Non verificabile',reason:'Canone con righe correlate non verificabili; completare il perimetro',expected:null,delta:null}:finish(g,c.rate,c));}
 return results.map(r=>{const signature=JSON.stringify([r.lineIds.slice().sort(),r.expected,r.actual,r.version,r.status]);const prev=state.issues[r.key];const reusable=prev&&(!prev.signature||prev.signature===signature)&&r.status==='Scostamento';return {...r,signature,issue:reusable?prev:{status:r.status==='Scostamento'?'Da verificare':r.status==='Non verificabile'?'Non verificabile':'Regolare',confirmed:0,recovered:0,notes:prev&&!reusable?'Controllo ricalcolato: riesaminare l’esito storico.':'',owner:''}}});
}
function finish(b,expected,c){const delta=round(b.actual-expected);const tolerance=round(Math.max(c.tolerance||0,Math.abs(expected)*(c.tolerancePct||0)/100));return {...b,expected:round(expected),delta,tolerance,status:Math.abs(delta)>tolerance?'Scostamento':'Regolare',reason:Math.abs(delta)>tolerance?'Differenza oltre tolleranza':'Differenza entro tolleranza',deltaPct:expected>0?delta/expected*100:null}}
export function scope(state,period='all',site='all',supplier='all'){const inv=state.invoices.filter(i=>(period==='all'||i.date?.slice(0,7)===period)&&(site==='all'||i.site===site)&&(supplier==='all'||i.supplierId===supplier));const ids=new Set(inv.map(x=>x.id)); const allChecks=checks(state);const cr=allChecks.filter(c=>c.invoiceIds.some(i=>ids.has(i))).map(c=>c.invoiceIds.every(i=>ids.has(i))?c:{...c,status:'Non verificabile',reason:'Gruppo canone parzialmente fuori filtro; estendere il perimetro',expected:null,delta:null,issue:{status:'Non verificabile'}});return {invoices:inv,results:cr}}
export function stats(state,period='all',site='all',supplier='all'){
 const {invoices,results}=scope(state,period,site,supplier);
 const eligible=invoices.filter(i=>i.type!=='TD04'&&i.currency==='EUR');
 const total=sum(eligible,i=>sum(i.lines,l=>Math.max(0,l.net||0)));
 const controlled=results.filter(r=>r.status!=='Non verificabile');
 const coveredIds=new Set(controlled.flatMap(r=>r.lineIds));
 // Only in-scope line values, counted once.
 const covered=sum(eligible,i=>sum(i.lines.filter(l=>coveredIds.has(l.id)),l=>Math.max(0,l.net||0)));
 const checked=eligible.filter(i=>i.lines.some(l=>coveredIds.has(l.id))).length;
 const complete=eligible.filter(i=>i.lines.length>0&&i.lines.every(l=>coveredIds.has(l.id))).length;
 const anomaly=results.filter(r=>r.status==='Scostamento');
 const unresolved=anomaly.filter(r=>['Da verificare','In chiarimento','Errore confermato'].includes(r.issue.status));
 const possible=sum(unresolved.filter(r=>['Da verificare','In chiarimento'].includes(r.issue.status)),r=>Math.max(0,r.delta||0));
 const confirmed=sum(anomaly.filter(r=>['Errore confermato','Rettificata','Chiuso senza recupero'].includes(r.issue.status)),r=>r.issue.confirmed||0);
 const recovered=sum(anomaly,r=>r.issue.recovered||0);
 return{invoices:invoices.length,eligible:eligible.length,checked,complete,partial:checked-complete,total,covered,coverage:total?covered/total*100:0,numberCoverage:eligible.length?checked/eligible.length*100:0,anomalies:anomaly.length,open:unresolved.length,possible,confirmed,recovered,unverifiable:results.filter(x=>x.status==='Non verificabile').length,results};
}
export function docState(doc,asOf=ASOF){
 if(doc.status==='Mancante'||!doc.fileName)return 'Mancante';
 if(doc.expiry){const days=deltaDays(doc.expiry,asOf);if(days<0)return 'Scaduto';if(days<=30)return 'In scadenza'}
 return doc.status||'Presente';
}
export function deadlines(state){const today=state.asOf||ASOF;return [...state.docs.filter(d=>d.expiry).map(d=>({kind:'Documento',date:d.expiry,title:d.type,supplierId:d.supplierId,id:d.id,status:docState(d,today)})),...state.contracts.filter(c=>c.active&&c.end).map(c=>({kind:'Contratto',date:c.end,title:c.title,supplierId:c.supplierId,id:c.id,status:deltaDays(c.end,today)<0?'Scaduto':deltaDays(c.end,today)<=30?'In scadenza':'Programmato'})),...state.reviews.filter(r=>r.status!=='Conclusa'&&r.due).map(r=>({kind:'Revisione',date:r.due,title:r.title,supplierId:r.supplierId,id:r.id,status:r.status}))].sort((a,b)=>a.date.localeCompare(b.date))}
export function budget(state,period='all',site='all',supplier='all'){const ms=period==='all'?[...new Set([...(state.mode==='workspace'?[state.asOf.slice(0,7)]:months),...state.invoices.map(i=>i.date.slice(0,7))])]:[period];return sum(ms,m=>sum(state.contracts.filter(c=>(site==='all'||c.site===site)&&(supplier==='all'||c.supplierId===supplier)&&c.start<=periodEnd(m)&&c.end>=m+'-01'),c=>c.rate*(c.mode==='fixed'?1:c.plannedQty||0)))}
export function invoiceKey(inv,body=0){return [inv.supplierId||norm(inv.supplierName),inv.type,inv.number,inv.date,body].join('|')}
export function matchCandidates(state,inv,line){return state.contracts.filter(c=>c.active&&c.supplierId===inv.supplierId&&(!line.unit||normalizeUnit(line.unit)===normalizeUnit(c.unit))&&(!line.pStart||line.pStart>=c.start)&&(!line.pEnd||line.pEnd<=c.end))}
export function applyMatch(state,inv,line){
 const candidates=matchCandidates(state,inv,line);
 const rule=state.rules.find(r=>r.supplierId===inv.supplierId&&r.fingerprint===norm(line.description)+'|'+normalizeUnit(line.unit)&&r.enabled);
 if(rule&&candidates.some(c=>c.id===rule.contractId))line.contractId=rule.contractId;
 else {const exact=candidates.filter(c=>line.ref&&norm(c.ref)===norm(line.ref));if(exact.length===1)line.contractId=exact[0].id}
 return line;
}
