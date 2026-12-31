# CostGuard — Guida alla prima pubblicazione indipendente

## A. Account (intestati al proprietario)
1. GitHub: https://github.com/signup — account personale dedicato, email verificata, autenticazione a due fattori e codici di recupero conservati privatamente.
2. Supabase: https://supabase.com/dashboard — accesso con GitHub, organizzazione/progetto sotto il proprio controllo.
3. Vercel: https://vercel.com/signup — accesso con GitHub; autorizzare la sola repository CostGuard, ove possibile.

Non comunicare password, codici OTP, segreti del database o recovery code. L'indirizzo e il nome della repository e del progetto (non le credenziali) sono sufficienti per coordinare i passaggi. Se questo è un progetto personale non commerciale, Vercel Hobby può essere utilizzato per collaudo, ma per un uso commerciale o professionale selezionare un piano idoneo. Verificare sempre condizioni e costi dei provider prima di attivare risorse.

## B. Repository indipendente
1. GitHub > New repository, nome `costguard`, visibilità **Private**, non inizializzare con README se si carica tutto il pacchetto.
2. Estrarre CostGuard_Autonomo_D1.zip. Nel repository vanno i contenuti della directory CostGuard (package.json, dist/, supabase/, scripts/, tests/, ecc.), non lo ZIP come singolo file.
3. Metodo semplice: GitHub Desktop (https://desktop.github.com), clonare il repository, copiare il contenuto della cartella estratta dentro il clone, Commit e Push. Includere .gitignore e .github se visibili. In alternativa:
   - aprire terminale nella cartella estratta;
   - `git init`
   - `git branch -M main`
   - `git add .`
   - `git commit -m "CostGuard autonomous D1 alpha"`
   - `git remote add origin https://github.com/NOME_UTENTE/costguard.git`
   - `git push -u origin main`
   Autenticarsi con i flussi ufficiali di GitHub; non inserire token in URL.
4. Verificare che repo resti privata, workflow CI verde e nessun dato riservato sia committato. Il file config.mjs può essere ignorato: build lo genera.

## C. Primo indirizzo autonomo, solo demo
1. Vercel > Add New > Project > Import la repository privata costguard.
2. Project Name: costguard (se disponibile). Framework Preset: Other. Root Directory: radice repo. Configurazione da vercel.json; Build Command `npm run build`; Output Directory `dist`.
3. Non aggiungere variabili Supabase per la prima prova della demo. Deploy.
4. Aprire l'URL HTTPS che Vercel assegna (un sottodominio vercel.app, non un indirizzo già acquistato). Non usare il nome di esempio come URL certo.
5. Verificare landing, menu, grafo, import di file sintetico, modifica fornitore, export e reset. Accedi deve mostrare correttamente «Backend da configurare».
6. Il piano gratuito Hobby è solo personale/non commerciale; per uso professionale o lancio a clienti, verificare e scegliere Pro o hosting alternativo compatibile prima di procedere. Subdominio incluso non equivale a piano gratuito per qualsiasi uso.
7. Per tornare indietro: scegliere il precedente deploy stabile via dashboard Vercel, tenendo conto che schema e dati backend non vengono ripristinati insieme al frontend.

## D. Database e autenticazione (solo collaudo con dati fittizi)
1. Supabase: creare organizzazione e poi New Project, nome `costguard-pilot`, regione specifica Central EU (Frankfurt). Scegli e conserva la database password privatamente. Non condividere la password; serve all'amministratore, non al sito.
2. SQL Editor > New query. Copiare l'intero contenuto di supabase/migrations/202612310001_costguard.sql e Run su progetto nuovo, vuoto. Controllare che sia riuscito; non eseguirla due volte. In caso di errore non modificare tabelle a caso: registrare messaggio e rollback.
3. Verificare tabelle public.workspaces, workspace_members, workspace_state, workspace_events; RLS abilitata. Verificare Storage bucket costguard-documents con Public disabilitato, policy di lettura e inserimento. Nessuna chiave elevata nel client.
4. Auth: mantenere provider email/password, verifica email obbligatoria e rate limit. Impostare Site URL all'URL Vercel di produzione e autorizzare solo redirect pertinenti. Il link email può riportare alla homepage; accedere poi esplicitamente con password. Per il primo test utilizzare esclusivamente account di test autorizzati; se il provider di email predefinito limita invii a indirizzi autorizzati, configurare SMTP di prova o creare account confermato dall'admin soltanto per collaudo. Non abilitare la registrazione pubblica senza anti-abuso, gestione recupero e email di produzione.
5. Settings / API Keys: copiare Project URL e **Publishable key** (sb_publishable_...). Non usare sb_secret_, service_role o password database.
6. Vercel Project > Settings > Environment Variables: impostare SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY per Production, non per preview condivise non autorizzate. Ricreare il deploy affinché il build incorpori le variabili pubblicabili. Non committarle accidentalmente in file .env.
7. App > Accedi > Crea account di prova. Dopo conferma email, aprire login e creare workspace vuoto. È prevista una sola area per proprietario per questa alpha.
8. Configurare iscrizioni chiuse o accesso riservato ai tester dopo il provisioning; il pulsante di registrazione rimane nell'alpha e il backend deve rifiutare signup non autorizzati. Non usare dati reali.

## E. Checklist di collaudo obbligatoria
- Login con due utenti di prova indipendenti (A e B); ciascuno crea il suo workspace.
- A crea fornitore, contratto, fattura e requisito sintetico. Ricaricamento e logout/login conservano il record. B non vede nulla di A. Demo non mostra dati di A o B.
- Come A, tentare lettura diretta via API del workspace B: zero righe. Tentare RPC save_workspace con id di B: deve essere negata. Tentare insert/update/deletion diretti (client authenticated/anon): negati. Come anon, SELECT e RPC negate. Non usare chiavi amministrative per questi test.
- A allega un PDF di prova: URL pubblico non accessibile; B non può leggere o scrivere percorso A. Tentativi di sovrascrittura e path fuori perimetro falliscono. Provare >10MB e tipo rifiutato.
- Aprire due sessioni simultanee sullo stesso workspace: salvare una, poi modificare l'altra; aggiornamento con revisione vecchia deve fallire e UI deve chiedere esportazione/ricarica. Nessuna sovrascrittura silenziosa.
- Provare refresh sessione, login errato, scadenza, logout, assenza connessione, limite snapshot, reset demo, import duplicato e righe senza mapping. Verificare console ed errori.
- Verificare log server (attore e revisione), esportazione JSON, backup/ripristino con file binari in ambiente nuovo. RLS e storage da ritestare dopo ogni migration.
- Test UI desktop/mobile, accessibilità, sicurezza di input e output, test XSS, CSP, protezione account/rate limit e flussi privacy.
- Prima della produzione: completare i punti README, eseguire penetration test/review indipendente, definire SLA, policy privacy, ruoli e autorizzazioni, trattamento e conservazione, monitoraggio costi e backup. Regione UE non equivale automaticamente a conformità GDPR.

## F. Dominio dopo il pilot
Il nome CostGuard e la disponibilità del dominio vanno verificati prima di acquisti e uso commerciale. Registrare il dominio a nome del titolare. Vercel > Settings > Domains > Add Existing e configurare i record DNS indicati dal provider, verificare HTTPS, aggiornare Site URL Supabase e redirect email. Nessuna modifica di brand o codice sostanziale per cambiare dominio.

## Documentazione ufficiale
- https://docs.github.com/en/get-started/onboarding/getting-started-with-your-github-account
- https://vercel.com/docs/git
- https://vercel.com/legal/terms
- https://vercel.com/docs/domains/working-with-domains/add-a-domain
- https://supabase.com/docs/guides/platform/regions
- https://supabase.com/docs/guides/getting-started/api-keys
- https://supabase.com/docs/guides/auth/passwords
- https://supabase.com/docs/guides/database/functions
- https://supabase.com/docs/guides/storage/security/access-control
