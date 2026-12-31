# CostGuard D1.1 alpha.2 — recapito delle richieste con Gmail

## Funzionamento
Il form della homepage invia la richiesta a `/api/contact`, una funzione server di Vercel. La funzione usa Gmail SMTP su TLS (porta 465) attraverso Nodemailer; il mittente e l'unico destinatario sono la casella Gmail configurata, l'indirizzo del visitatore è solo Reply-To. Il visitatore non deve registrarsi né usare un programma di posta. L'indirizzo destinatario, la password per app e ogni segreto rimangono in variabili d'ambiente server-only, non nel browser. Il build emette solamente `contactEnabled`, un booleano. Il form è in simulazione se il recapito non è abilitato.

Conferma di invio significa che il server SMTP ha accettato il messaggio; non è garanzia di consegna nella posta in arrivo. La demo file offline resta simulata.

## Fase 1: collaudo limitato sulla preview protetta, prima del merge
1. Nell'account Google esistente, verifica la disponibilità della verifica in due passaggi e delle password per app: https://myaccount.google.com/apppasswords. Se la funzione non è disponibile o non vuoi autorizzare la casella, non disabilitare protezioni e lascia il modulo simulato. Google sconsiglia le password per app quando è disponibile un'alternativa OAuth. Una password per app concede accesso all'account mediante protocolli supportati; non è un token limitato al solo invio. Se la casella contiene dati riservati, preferire una casella dedicata.
2. Genera personalmente una singola password per app, con nome CostGuard. Non inviare la password normale o per app in chat, né salvarla in repository, file o codice. Puoi revocarla da Google.
3. In Vercel, progetto CostGuard → Settings → Environment Variables, aggiungi le variabili **soltanto per Preview (ramo d1-1-alpha2)**:
   - `GMAIL_USER` = `alebas2584@gmail.com`
   - `GMAIL_APP_PASSWORD` = password per app generata (variabile sensibile; se copiata con spazi, il codice li rimuove)
   - `CONTACT_ENABLED` = `1`
   La funzione richiede il valore di sistema `VERCEL_ENV=preview` per l'anteprima, normalmente esposto da Vercel. Non impostarlo manualmente per aggirare il controllo. Non settare `CONTACT_PUBLIC_ENABLED` in preview. Eventuali vecchie variabili Resend non vengono più utilizzate.
4. Redeploy del ramo preview. Il pulsante passa da «Simula invio» a «Invia richiesta» solo se la configurazione è completa. Da preview protetta prova una richiesta con nome di prova e recapito controllato da te, quindi controlla l'effettiva ricezione in Gmail (anche Spam). Verifica Reply-To e argomento.
5. Se l'invio non funziona, consulta i log Vercel limitatamente all'errore senza condividere segreti o dati di visitatori. Il codice non registra credenziali o payload nei log. Gmail può bloccare accessi SMTP insoliti e applica quote; Vercel considera generalmente più affidabile l'invio via API rispetto a SMTP. Non attenuare le protezioni Google/TLS. In caso di problemi non promuovere la configurazione in produzione.

## Fase 2: produzione solo dopo le protezioni e la privacy
Il modulo impiega controlli strutturali, limite corpo richiesta, controllo origine, honeypot, rate limit best-effort per istanza, limite aggregato, timeout, destinatario fisso, TLS con verifica del certificato. Non è un sistema antispam distribuito. Prima del pubblico: collaudare un limite distribuito/WAF o protezione antispam idonea per POST /api/contact, quote, monitoraggio abusi, informativa completa sul trattamento dei recapiti, tempi di conservazione, fornitori e diritti, con collegamento nel modulo; definire titolare, procedure e accessi. Non utilizzare dati reali di fornitori.

Dopo il collaudo protetto, il merge può essere fatto senza attivare il modulo pubblico. Per abilitare l'invio pubblico, solo dopo i gate sopra, impostare GMAIL_USER, GMAIL_APP_PASSWORD e CONTACT_ENABLED=1 in **Production** più `CONTACT_PUBLIC_ENABLED=1`; poi ridistribuire. Il backend e la UI si disattivano se la configurazione è incompleta o il contesto di esecuzione non è riconosciuto. La funzione non garantisce il recapito SMTP in produzione, la consegna reale va verificata. Per spegnere il modulo, impostare CONTACT_ENABLED=0 e redeploy; in caso di uso improprio revocare subito la password per app dall'account Google.

Se rispondi personalmente da Gmail, il tuo indirizzo potrà essere visibile nella risposta. Non ci sono integrazioni o dipendenze da servizi di chat.

## Riferimenti tecnici
- https://support.google.com/accounts/answer/185833
- https://vercel.com/kb/guide/sending-emails-from-an-application-on-vercel
- https://vercel.com/docs/environment-variables/managing-environment-variables
- https://nodemailer.com/guides/using-gmail
