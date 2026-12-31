// Server-only configuration. The build emits only a boolean; never serialize this object.
export function gmailConfig(env=process.env){
 if(env.CONTACT_ENABLED!=='1')return null;
 // Separate gate for the public site: enable only after anti-abuse/privacy review.
 if(env.VERCEL_ENV!=='preview'&&(env.VERCEL_ENV!=='production'||env.CONTACT_PUBLIC_ENABLED!=='1'))return null;
 const address=(env.GMAIL_USER||'').trim();
 const password=(env.GMAIL_APP_PASSWORD||'').replace(/\s/g,'');
 if(!/^[A-Za-z0-9.]+@(?:gmail|googlemail)\.com$/i.test(address)||!/^[A-Za-z0-9]{16}$/.test(password))return null;
 return {address,password};
}
