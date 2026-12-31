# CostGuard 2.0 — D1.1 Alpha autonoma
Versione 2.1.1-alpha.2 · 31 dicembre 2026

Applicazione di controllo economico e documentale lato committente.
HTML/CSS/JavaScript a moduli, PostgreSQL/Auth/Storage opzionali. Nessun servizio proprietario di chat è richiesto per far funzionare l'app. Nessun account o servizio AI è necessario in modalità demo. Tutti gli account tecnici e il repository sono del titolare del progetto.

## Stato della consegna
- D1.1 alpha.2: homepage estesa sulla base di 40 fattori decisionali, tre modalità di navigazione esplicite, prezzi indicativi ridotti (0/25/49/99 €/mese), FAQ con azioni, conciliazione bilaterale, AI e modello di verifica indipendente **in sviluppo**; modulo commerciale contestuale con invio server-side predisposto, disabilitato finché non viene configurato e collaudato. Il destinatario non compare nel frontend.
- D1.1: nuova homepage orientata al valore, dashboard centrata sulle priorità, KPI compatti, onboarding guidato per workspace nuovi, report raggruppati, strumenti avanzati richiudibili. Nessuna modifica alle tabelle, alle regole di sicurezza o alla configurazione del backend.
- Interfaccia approvata e motore di controllo D0 preservati: fornitori, contratti, fatture XML/CSV, regole, scostamenti, documenti, scadenze, revisioni, grafici, export, simulazioni.
- Modalità **demo locale** completamente separata, con 7 fornitori, 8 contratti, 49 fatture e dati sintetici.
- Modalità **area riservata di collaudo**, attivabile dopo provisioning: email/password, conferma email, workspace iniziale vuoto, autenticazione verificata dal backend, persistenza su PostgreSQL, revisione ottimistica, bucket file privato, log eventi di sincronizzazione.
- Implementazione di base per isolamento workspace e scrittura tramite RPC con controllo del ruolo. Una sola area per proprietario nell'alpha; niente inviti o gestione ruoli da interfaccia.
- **Non è un rilascio produttivo**: migration e integrazione cloud richiedono un progetto Supabase e test reali; non è stato fatto alcun deploy esterno né acquistato un dominio. Non caricare dati reali, personali o riservati prima del collaudo e della valutazione privacy/sicurezza.

## Avvio in locale (Windows/macOS/Linux)
1. Installa Node.js 22 o successivo e apri il terminale nella cartella estratta (quella che contiene package.json).
2. Esegui `npm run build` (senza configurazione cloud genera la demo).
3. Esegui `npm run dev` e apri http://127.0.0.1:8080
4. Installa la dipendenza di recapito SMTP con `npm ci --ignore-scripts`, poi esegui `npm test`. La demo non richiede un account email.

Il server locale serve unicamente file statici. Non mettere segreti in dist/. Non è un server destinato a Internet.

## Pubblicazione: guida operativa
Vedi **DEPLOY.md**, che dettaglia account, repository, configurazione, variabili, migration, test e ritorno al deploy precedente.
Per il primo deploy **solo demo**, bastano repository e hosting: il backend può essere collegato in un secondo momento.
L'app usa una configurazione client generata dal build da:
- SUPABASE_URL, URL HTTPS del progetto Supabase standard
- SUPABASE_PUBLISHABLE_KEY, esclusivamente la chiave pubblicabile con prefisso sb_publishable_

Il file config.mjs è pubblico. Non deve contenere password, chiavi secret/service_role o stringhe di connessione. In loro assenza l'area riservata spiega che il backend non è configurato.

## Struttura
- dist/index.html, styles.css, app.js: UI e navigazione.
- dist/domain.mjs, importer.mjs: dominio, parser e controlli locali.
- dist/cloud.mjs: client Auth/REST/Storage, coda salvataggi.
- scripts/build.mjs / serve.mjs: build e server di prova.
- supabase/migrations/202612310001_costguard.sql: tabelle, policy RLS, RPC e bucket.
- tests/: test del dominio, parser, client cloud e rendering statico delle sezioni.
- vercel.json: build, output e policy browser di base.
- .github/workflows/test.yml: CI.

## Aspetti da completare prima di dati reali
La persistenza D1 è uno **snapshot JSONB** di massimo 5 MB con revisione atomica, utile per collaudo del prodotto; non è il modello relazionale definitivo. Il backend verifica la forma principale e le autorizzazioni, ma non ogni regola contabile. Prima del lancio: tabelle normalizzate e validazioni server-side, calcolo decimale esatto, motore versionato, audit indipendente verificato, RBAC e inviti, recupero password/MFA, sessioni e XSS review, scansione file, limiti richieste e quote, monitoraggio, backup testato inclusi oggetti storage, eliminazione dati/retention, procedure incidenti, termini e privacy. Il backup JSON non contiene i documenti binari e non è una strategia di disaster recovery.

I token utente sono mantenuti in sessionStorage (per scheda) nella alpha; mitigazione CSP di base, non garanzia contro XSS. L'API usa chiave pubblicabile e token utente, non service_role. Il registro eventi server documenta revisioni e utente, ma le etichette delle modifiche sono fornite dal client; non è un audit contabile immutabile. I vecchi allegati restano nel bucket; nel collaudo la cancellazione diretta è bloccata e la pulizia è amministrativa. Il bucket non effettua scansione malware. CSV/XML sono interpretati nel browser, il record estratto viene salvato in cloud solo nell'area riservata. Per la demo non sono caricati file sul server.

Il prodotto non offre autenticazione professionisti esterni, notifiche email operative, pagamenti, verifica legale/fiscale, OCR, integrazione SdI o AI. Le versioni/piani sono indicativi. Esiti e recuperi restano manuali; le quantità non costituiscono evidenza verificata. Note credito separate, no acquisizione P7M/ZIP o validazione XSD completa.

## Verifiche svolte
26 test Node passanti al momento della consegna; HTTP locale e sintassi JS controllati. I test client cloud impiegano risposte simulate, non un progetto attivo. Il rendering è verificato tramite DOM minimo; non è stato possibile ripetere il collaudo browser end-to-end in questo ambiente. Prima della pubblicazione con dati di prova seguire DEPLOY.md.

## Contatto commerciale
Il modulo usa il relay Vercel con Gmail SMTP mediante una password per app, non la password normale dell’account. Non serve un nuovo account se la casella Gmail è già esistente e supporta le password per app. Vedi CONTATTI.md per procedura, rischi, collaudo, protezioni e limiti. Nessun indirizzo di destinazione o segreto viene inserito nel client; la preview offline simula l’invio senza trasmettere dati.
