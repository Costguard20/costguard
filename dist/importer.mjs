import {id,round,validDate,norm,invoiceKey,applyMatch} from './domain.mjs';
function num(x,decimalComma=false){if(x===null||x===undefined||String(x).trim()==='')return null;let v=String(x).trim();if(decimalComma)v=v.replace(',','.');return /^[+-]?\d+(?:\.\d+)?$/.test(v)&&Number.isFinite(+v)?+v:null}
const first=(e,t)=>Array.from(e?.getElementsByTagName('*')||[]).find(n=>n.localName===t);
const all=(e,t)=>Array.from(e?.getElementsByTagName('*')||[]).filter(n=>n.localName===t);
const val=(e,t)=>first(e,t)?.textContent?.trim()||'';
function findSupplier(state,reference,name,vat=''){let c=state.suppliers.filter(s=>norm(s.id)===norm(reference)||norm(s.code)===norm(reference)||(vat&&s.vat&&norm(s.vat)===norm(vat))||norm(s.name)===norm(name)||norm(s.name)===norm(reference));return c.length===1?c[0].id:''}
export function parseXML(text,state,source){
 if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('XML con DTD/ENTITY non supportato.');
 const xml=new DOMParser().parseFromString(text,'application/xml');if(xml.querySelector('parsererror'))throw Error('XML non valido.');
 if(xml.documentElement.localName!=='FatturaElettronica')throw Error('Formato non riconosciuto: atteso FatturaElettronica.');
 const h=first(xml,'CedentePrestatore'), an=first(h,'Anagrafica'); const vat=val(h,'IdCodice'), name=val(an,'Denominazione')||[val(an,'Nome'),val(an,'Cognome')].filter(Boolean).join(' ');
 if(!name&&!vat)throw Error('Identità cedente mancante.');
 const bodies=all(xml,'FatturaElettronicaBody');if(!bodies.length)throw Error('Corpo fattura mancante.');
 return bodies.map((b,body)=>{
  const g=first(b,'DatiGeneraliDocumento'),number=val(g,'Numero'),date=val(g,'Data'),type=val(g,'TipoDocumento'),currency=val(g,'Divisa')||'EUR';
  if(!number||!validDate(date)||!type)throw Error('Numero, data o tipo documento mancanti/non validi.');
  const supplierId=findSupplier(state,'',name,vat), inv={id:id(),supplierId,supplierName:name||vat,vat,number,date,type,currency,site:'Non allocata',source,body,lines:[]};
  const ref=val(first(b,'DatiContratto'),'IdDocumento')||val(first(b,'DatiOrdineAcquisto'),'IdDocumento');
  const ls=all(b,'DettaglioLinee');if(!ls.length)throw Error('Nessuna riga di dettaglio.');
  inv.lines=ls.map(l=>{
   const quantity=num(val(l,'Quantita')),unitPrice=num(val(l,'PrezzoUnitario')),net=num(val(l,'PrezzoTotale')); let eff=unitPrice,ok=Number.isFinite(unitPrice)&&Number.isFinite(quantity)&&Number.isFinite(net);
   for(const sm of all(l,'ScontoMaggiorazione')){const t=val(sm,'Tipo'),v=num(val(sm,'Percentuale')),a=num(val(sm,'Importo'));if(!['SC','MG'].includes(t)||(v===null&&a===null)||(v!==null&&a!==null)){ok=false;continue}if(v!==null)eff*=1+(t==='MG'?v:-v)/100;else eff+=(t==='MG'?a:-a)}
   const line={id:id(),description:val(l,'Descrizione')||'Riga senza descrizione',quantity,unit:val(l,'UnitaMisura'),unitPrice,net,pStart:val(l,'DataInizioPeriodo'),pEnd:val(l,'DataFinePeriodo'),ref,contractId:'',reconciled:ok&&Math.abs(round(quantity*eff)-net)<=.02};
   return applyMatch(state,inv,line)
  });inv.key=invoiceKey(inv,body);return inv
 })
}
function csvRows(text,sep){let rows=[],row=[],field='',q=false;for(let i=0;i<text.length;i++){let c=text[i];if(c==='"'){if(q&&text[i+1]==='"'){field+='"';i++}else q=!q}else if(c===sep&&!q){row.push(field);field=''}else if((c==='\n'||c==='\r')&&!q){if(c==='\r'&&text[i+1]==='\n')i++;row.push(field);if(row.some(x=>x.trim()))rows.push(row);row=[];field=''}else field+=c}if(q)throw Error('CSV: virgolette non chiuse.');row.push(field);if(row.some(x=>x.trim()))rows.push(row);return rows}
export function parseCSV(raw,state,source){
 const text=raw.replace(/^\uFEFF/,'');const headersLine=text.split(/\r?\n/)[0];const sep=headersLine.includes(';')?';':',';
 const rows=csvRows(text,sep),headers=(rows.shift()||[]).map(norm); const required=['supplier_reference','invoice_number','invoice_date','description','quantity','unit','unit_price','line_net','service_period_start','service_period_end'];
 const missing=required.filter(x=>!headers.includes(x));if(missing.length)throw Error('Colonne mancanti: '+missing.join(', ')+'. Scarica il modello CSV.');
 const groups=new Map();
 for(let i=0;i<rows.length;i++){
  const row=rows[i];if(row.length!==headers.length)throw Error('CSV: numero campi non valido, riga '+(i+2));
  const o=Object.fromEntries(headers.map((h,n)=>[h,row[n]?.trim()||'']));
  if(!o.invoice_number||!o.supplier_reference||!validDate(o.invoice_date))throw Error('CSV: identificativo o data non valida alla riga '+(i+2));
  const supplierId=findSupplier(state,o.supplier_reference,o.supplier_name||''),supplierName=o.supplier_name||o.supplier_reference, key=[supplierId||norm(supplierName),o.doc_type||'TD01',o.invoice_number,o.invoice_date].join('|');
  if(!groups.has(key))groups.set(key,{id:id(),supplierId,supplierName,number:o.invoice_number,date:o.invoice_date,type:o.doc_type||'TD01',currency:o.currency||'EUR',site:o.site_code||'Non allocata',source,body:0,lines:[]});
  const inv=groups.get(key),quantity=num(o.quantity,sep===';'),unitPrice=num(o.unit_price,sep===';'),net=num(o.line_net,sep===';');
  if(net===null)throw Error('CSV: totale netto non valido alla riga '+(i+2));
  const line={id:id(),description:o.description||'Riga senza descrizione',quantity,unit:o.unit,unitPrice,net,pStart:o.service_period_start,pEnd:o.service_period_end,contractId:'',ref:o.contract_ref||'',reconciled:quantity!==null&&unitPrice!==null&&Math.abs(round(quantity*unitPrice)-net)<=.02};
  inv.lines.push(applyMatch(state,inv,line));
 }
 if(!groups.size)throw Error('CSV senza dati.');
 return [...groups.values()].map(inv=>({...inv,key:invoiceKey(inv,0)}))
}
export const templateCSV='supplier_reference;invoice_number;invoice_date;description;quantity;unit;unit_price;line_net;service_period_start;service_period_end;contract_ref;site_code;currency;doc_type\nPUL;DEMO-XML-002;2026-12-31;Pulizie ordinarie Milano;400;h;19,20;7680,00;2026-12-01;2026-12-31;CG-PUL-01;Milano;EUR;TD01\n';
export const templateXML=`<?xml version="1.0" encoding="UTF-8"?>
<p:FatturaElettronica xmlns:p="http://ivaservizi.agenziaentrate.gov.it/docs/xsd/fatture/v1.2" versione="FPR12">
<FatturaElettronicaHeader><CedentePrestatore><DatiAnagrafici><IdFiscaleIVA><IdPaese>IT</IdPaese><IdCodice>00000000000</IdCodice></IdFiscaleIVA><Anagrafica><Denominazione>Alfa Servizi S.r.l.</Denominazione></Anagrafica></DatiAnagrafici></CedentePrestatore></FatturaElettronicaHeader>
<FatturaElettronicaBody><DatiGenerali><DatiGeneraliDocumento><TipoDocumento>TD01</TipoDocumento><Divisa>EUR</Divisa><Data>2026-12-31</Data><Numero>DEMO-XML-001</Numero></DatiGeneraliDocumento><DatiContratto><IdDocumento>CG-PUL-01</IdDocumento></DatiContratto></DatiGenerali>
<DatiBeniServizi><DettaglioLinee><NumeroLinea>1</NumeroLinea><Descrizione>Pulizie ordinarie Milano</Descrizione><Quantita>400</Quantita><UnitaMisura>h</UnitaMisura><DataInizioPeriodo>2026-12-01</DataInizioPeriodo><DataFinePeriodo>2026-12-31</DataFinePeriodo><PrezzoUnitario>19.20</PrezzoUnitario><PrezzoTotale>7680.00</PrezzoTotale><AliquotaIVA>22.00</AliquotaIVA></DettaglioLinee></DatiBeniServizi></FatturaElettronicaBody></p:FatturaElettronica>`;
