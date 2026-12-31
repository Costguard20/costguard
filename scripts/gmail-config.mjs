// Server-only configuration. The filename is retained to ease the overlay upgrade.
// The build emits a boolean; never serialize this object or the recipient.
export function contactConfig(env=process.env){
 if(env.CONTACT_ENABLED!=='1')return null;
 if(env.VERCEL_ENV!=='preview'&&(env.VERCEL_ENV!=='production'||env.CONTACT_PUBLIC_ENABLED!=='1'))return null;
 const destination=(env.FORMSUBMIT_DESTINATION||'').trim();
 // Accept a Gmail address for initial confirmation or FormSubmit's opaque token.
 if(!/^[A-Za-z0-9.]+@(?:gmail|googlemail)\.com$/i.test(destination)&&!/^[A-Za-z0-9_-]{16,128}$/.test(destination))return null;
 return {destination};
}
