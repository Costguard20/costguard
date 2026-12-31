export const topics=Object.freeze({
  Free:'Piano Free',Professional:'Piano Professional',Business:'Piano Business',Managed:'Piano Managed',
  AI:'Pilota AI',Verification:'Verifica documentale indipendente',Conciliation:'Conciliazione degli scostamenti',
  General:'Informazioni e demo personalizzata',Integration:'Importazione e integrazioni',Security:'Sicurezza e gestione dei dati',
  ROI:'Valutazione economica e pilota'
});
export function contactTopic(key='General'){return Object.hasOwn(topics,key)?topics[key]:topics.General}
export function validateContact(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Richiesta non valida.');
  const str=(key,max,required=false)=>{
    if(raw[key]!==undefined&&typeof raw[key]!=='string')throw Error('Campo non valido.');
    const value=(raw[key]||'').trim();
    if(value.length>max||(required&&!value))throw Error('Compila i campi richiesti rispettando i limiti indicati.');
    return value;
  };
  if(str('website',120))throw Error('Richiesta non valida.');
  const intent=str('intent',40,true);
  if(!Object.hasOwn(topics,intent))throw Error('Argomento non valido.');
  const name=str('name',100,true),email=str('email',254,true),company=str('company',120),message=str('message',1200);
  if(!/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(email)||/[\r\n]/.test(email))throw Error('Inserisci un indirizzo email valido.');
  if(raw.consent!==true)throw Error('Conferma di voler essere ricontattato.');
  return {intent,topic:topics[intent],name,email,company,message};
}
