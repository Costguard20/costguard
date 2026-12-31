# CostGuard D1.1 alpha.2 — attivazione richieste commerciali

## Funzionamento
Dalla homepage, «Prova il piano», «Richiedi una demo» e i pulsanti AI, conciliazione, verifica indipendente, FAQ e pilota aprono il medesimo modulo con argomento preimpostato. Il visitatore inserisce nome, email, azienda (facoltativa), messaggio (facoltativo) e richiesta di ricontatto. Il browser non conosce il destinatario: invia il payload solo alla funzione same-origin `/api/contact`, che inoltra una richiesta testuale al servizio di recapito elettronico. Nessun invio a indirizzi arbitrari è previsto. Non si apre il programma di posta, non si registra un account e non si acquista un piano.

La demo HTML standalone non effettua alcuna chiamata di rete e mostra esplicitamente «Simula invio». Anche il deployment senza configurazione email resta in simulazione. La conferma dell'API è accettazione per l'invio, non prova di consegna nella casella finale.

## Configurazione su Vercel (da effettuare dopo l'approvazione della preview)
1. Crea un account presso Resend, servizio email usato da questa implementazione. Non fornire la password della tua casella Gmail. Verifica un mittente autorizzato; per il test limitato usa i meccanismi di prova supportati da Resend, e per uso pubblico configura un dominio mittente autorizzato. Non è stato registrato/acquistato alcun dominio.
2. Crea una chiave API con soli permessi di invio e mettila nelle variabili d'ambiente **server** di Vercel. Non inserirla nel frontend, in GitHub o in chat.
3. In Project Settings → Environment Variables, configura in ambiente controllato:
   - `CONTACT_TO_EMAIL` = `alebas2584@gmail.com` (destinatario privato).
   - `CONTACT_FROM_EMAIL` = mittente autorizzato da Resend, ad esempio un indirizzo CostGuard su un dominio verificato.
   - `RESEND_API_KEY` = chiave API di invio.
   - `CONTACT_ENABLED` = `1` **solo dopo** le verifiche di protezione e privacy sotto.
4. Effettua un nuovo deploy; build.mjs esporrà esclusivamente il booleano contactEnabled, mai i valori delle variabili email. Testa la consegna nella tua casella con un recapito sintetico o controllato. Verifica la risposta a Reply-To; il messaggio deve recare l'interesse selezionato. Controlla rifiuto input invalidi, superficie pubblica, protezioni e assenza di dati personali nei log.
5. Se l'invio non funziona, disattiva CONTACT_ENABLED e ridistribuisci. Il sito continua a funzionare e il modulo ritorna in modalità simulata.

## Protezioni obbligatorie prima del traffico pubblico
Il codice include validazione strutturale e dei limiti dei campi, limite del corpo richiesta, controllo origine, honeypot, rate limit best-effort per istanza e limite aggregato, timeout, destinatario fisso e uso di testo semplice. Non registra i contenuti dei lead nel database CostGuard. Le protezioni in memoria non sono distribuite tra istanze Vercel e il controllo dell'Origin non impedisce un bot HTTP; non equivalgono a una difesa antispam completa.

Prima di attivare il modulo per visitatori reali: definire e collaudare un limite distribuito/WAF o protezione antispam idonea per `POST /api/contact`, quote all'invio, controllo degli abusi e privacy notice completa sul trattamento dei recapiti, tempi di conservazione, fornitori di servizio e diritti, con collegamento nel modulo. Individuare il titolare del trattamento e procedure sicure. Verificare che il recapito email riceva anche i messaggi legittimi e che non siano pubblicati segreti. Niente allegati, nessun invio di documenti fornitori. Non è stata fatta una consegna reale, né un deploy esterno, né una verifica legale/privacy. Se rispondi personalmente da Gmail, il tuo indirizzo potrà essere visibile nella tua risposta; per un'identità commerciale separata valuta un indirizzo del dominio aziendale.

Riferimenti tecnici consultati:
- https://vercel.com/docs/functions/runtimes/node-js
- https://resend.com/docs/api-reference/emails/send-email
- https://resend.com/docs/dashboard/emails/send-test-emails
