# CostGuard D1.1 alpha.2 — recapito delle richieste senza account con FormSubmit

## Funzionamento
Il modulo commerciale invia a /api/contact sulla stessa origine del sito. La funzione Vercel valida i dati e inoltra solo i campi previsti a FormSubmit tramite HTTPS (API AJAX). Il destinatario, o il codice opaco opzionale fornito dopo conferma, rimane in una variabile privata sul server. Non occorre registrarsi a FormSubmit, attivare password per app Gmail o creare chiavi API. La prima richiesta in genere genera una mail di conferma; conferma e recapito effettivo vanno verificati. L'API può rifiutare richieste o richiedere verifica anti-spam; la funzione non bypassa le protezioni del servizio. Non promettere consegna se manca la conferma. Nessuna integrazione con servizi di chat.

## Una sola configurazione, prima in Preview
1. Carica i file della variante FormSubmit sul ramo **d1-1-alpha2** già aperto, senza cancellare altri file. Questa variante sostituisce Gmail SMTP; nessuna password Google va generata.
2. Vercel → CostGuard → Settings → Environment Variables: aggiungi soltanto per Preview (ramo d1-1-alpha2):
   - FORMSUBMIT_DESTINATION = alebas2584@gmail.com
   - CONTACT_ENABLED = 1
   Il contesto di esecuzione VERCEL_ENV deve essere quello di sistema, preview. Non impostare manualmente VERCEL_ENV. Non attivare CONTACT_PUBLIC_ENABLED.
3. Redeploy della Preview. Il pulsante passa da Simula invio a Invia richiesta se la configurazione è completa.
4. Nella preview protetta, scegli un piano e invia una sola richiesta sintetica, con nome Prova CostGuard, recapito tuo e testo test; non dati reali di terzi. Controlla posta e spam. Se FormSubmit invia la richiesta di conferma, clicca il link di attivazione nella tua email una sola volta. Se il sito mostra attivazione in attesa, non è conferma di invio. Dopo l'attivazione, verifica ricezione di una richiesta sintetica. Eventuale codice opaco fornito dal servizio può sostituire l'indirizzo in FORMSUBMIT_DESTINATION, sempre solo lato server.
5. Se l'invio non funziona o FormSubmit richiede verifica ulteriore, fermati e controlla i messaggi nella tua casella. Non disabilitare reCAPTCHA o altre protezioni del servizio per aggirare il problema. Non è stato svolto alcun invio reale durante lo sviluppo.
6. Il merge può essere fatto senza abilitare l'invio pubblico. Solo dopo le verifiche di protezione e privacy qui sotto, aggiungi le stesse variabili in Production e CONTACT_PUBLIC_ENABLED=1, redeploy e testa consegna sul dominio ufficiale. Una eventuale conferma specifica del dominio di produzione può essere richiesta dal fornitore.

## Privacy e protezione prima del pubblico
I dati del form vengono inviati a FormSubmit (oltre a Vercel e alla casella email), che dichiara conservazione delle richieste per 30 giorni. Non usare dati reali prima di verificare i termini, privacy, eventuale accordo di trattamento, ubicazione/trasferimento dei dati, tempi e modalità di cancellazione, predisporre l'informativa completa e collegarla al modulo. Il modal contiene già una breve indicazione del servizio e della retention dichiarata, che non sostituisce l'informativa. Non inviare allegati o documenti fornitori. Il relay prevede validazione, limite di dimensione, verifica dell'origine, honeypot, rate limit best-effort per istanza, limite aggregato, timeout, destinatario fisso e campi ammessi fissati; non equivale a protezione antispam distribuita. Prima di attivare l'invio ai visitatori, verificare e collaudare un limite distribuito/WAF o protezione antispam idonea per POST /api/contact e monitoraggio degli abusi.

L'API conferma esclusivamente che il servizio ha accettato il tentativo di inoltro: non è una ricevuta di consegna in Gmail. Se l'API risponde con attivazione/recaptcha o senza successo, l'app non mostra conferma. Se il servizio diventa indisponibile o le protezioni non sono sufficienti, impostare CONTACT_ENABLED=0 e ridistribuire. Il provider è esterno e non controllato dal titolare CostGuard; valutare idoneità, disponibilità e condizioni prima di adottarlo stabilmente.

Riferimenti tecnici:
- https://formsubmit.co/
- https://formsubmit.co/ajax-documentation
- https://formsubmit.co/documentation
- https://formsubmit.co/help
