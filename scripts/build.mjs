import {writeFileSync} from 'node:fs';
const url=(process.env.SUPABASE_URL||'').trim().replace(/\/$/,'');
const key=(process.env.SUPABASE_PUBLISHABLE_KEY||'').trim();
if(Boolean(url)!==Boolean(key))throw new Error('Impostare entrambe le variabili o nessuna.');
if(url&&!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url))throw new Error('Usare URL HTTPS del progetto Supabase.');
if(key&&!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))throw new Error('È ammessa esclusivamente la chiave pubblicabile sb_publishable_.');
writeFileSync(new URL('../dist/config.mjs',import.meta.url),'export const config = Object.freeze('+JSON.stringify({url,key})+');\n');
console.log(url?'Build con backend configurato':'Build demo autonoma, senza backend');
