# CostGuard D1.1 — Product refinement
**Versione:** 2.1.1-alpha.2 · 31 dicembre 2026  
**Base:** D1, già pubblicata su hosting indipendente e collegabile a Supabase.

## Cosa cambia
- Aggiornamento relay FormSubmit: sostituita la variante SMTP con una chiamata HTTPS al servizio FormSubmit, senza dipendenza Nodemailer, nuove registrazioni o password Gmail. Destinatario/token solo lato server, campi ammessi fissati, nessun invio a destinatari arbitrari. Conferma iniziale e collaudo reali ancora da svolgere. FormSubmit dichiara conservazione delle richieste per 30 giorni; nota nel modal, informativa completa e protezioni prima del pubblico. Gate Production mantenuto.
0. Alpha.2: revisione commerciale e UX sulla base di 20 motivi favorevoli e 20 contrari. Homepage potenziata per acquirenti, operations e direzione, visibilità dei tre ambienti, AI assistiva e modello di verifica indipendente in roadmap, confronto bilaterale degli scostamenti in roadmap, casi economici, condizioni di adozione, limiti, percorso pilota e FAQ operative. Piani indicativi da 0, 25, 49 e 99 €/mese; ROI predefinito da 49 €/mese. Il modulo di richiesta è legato al piano o argomento; relay server-side disattivato finché non configurato, senza indirizzo destinatario o credenziali nel client. Anteprima locale simulata e nessun invio reale effettuato. Vedi CONTATTI.md.
1. Homepage: promessa concreta (“Controlla ciò che paghi. Proteggi la tua marginalità”), anteprima dashboard su dataset fisso e sintetico, esempio controllabile da €280, spiegazione delle funzionalità con link demo diretti; metodo in quattro passaggi, casi d'uso e risposte alle domande frequenti. I prezzi originali sono mantenuti come ipotesi e non consentono acquisti.
2. Dashboard: quattro indicatori riuniti in un gruppo, anomalie e scadenze subito accessibili, importi e stati direttamente cliccabili, analisi spesa e qualità del controllo in secondo piano. Le scadenze sono riferite a tutti i fornitori; il perimetro dei KPI economici è indicato dai filtri.
3. Nuovo workspace: guida in tre passaggi (fornitore, contratto, fattura), con avanzamento basato sui record effettivamente creati. Se si cerca di aggiungere un contratto o documento senza fornitore, si apre la creazione dell'anagrafica.
4. Pannelli e navigazione: KPI meno frammentati, lista report raggruppata per scopo, strumenti avanzati raccolti in un pannello espandibile, spiegazione degli esiti economici disponibile su richiesta. Versioni e calcoli già presenti restano accessibili.
5. Stile: identità visiva verde preservata, tipografia e spaziature uniformate, responsività, maggiore attenzione al contrasto e al focus da tastiera.
6. Fix puntuale: budget mensile della pagina Contratti riferito al mese della data di riferimento, non più a dicembre 2026.

## Cosa non cambia
- Database, schema SQL, RLS, API cloud, token, storage privato, logica economica, parser e dataset demo sono invariati.
- Nessuna migrazione da rieseguire. Il relay aggiunge una funzione Vercel api/contact.mjs e il flag pubblico contactEnabled, senza modifica al database. Le variabili Supabase configurate in Vercel rimangono in produzione; non sono nel pacchetto.
- Nessun prezzo, servizio professionale o pagamento è attivo. L'area riservata resta ambiente di collaudo: non utilizzare dati reali.
- Non è stato eseguito alcun aggiornamento del repository remoto o deployment produttivo.

## Verifiche
26 test automatici passanti (21 precedenti + 2 test homepage/onboarding + 3 test form/configurazione/relay, con backend e SMTP simulati). Sono preservati importazioni e controlli, esiti, scadenze, deduplicazione, autorizzazioni client e sincronizzazione. Il rendering è verificato su DOM minimo e gli endpoint cloud sono simulati; nessun indirizzo di produzione è contattato. Non è stato possibile far girare il browser reale nel workspace locale. La verifica visuale completa e il collaudo integrato andranno svolti nella Preview Vercel (e, in seguito, su progetto pilota con dati di prova).

## Come pubblicare in anteprima senza modificare il sito attuale
1. Accedere alla repository privata Costguard20/costguard e creare un branch da main, ad esempio `d1-1-refinement`. Non caricare i file su main.
2. Estrarre il pacchetto di aggiornamento. Copiare esattamente i file contenuti, rispettando percorsi e nomi (in particolare dist/ e tests/). Se si usa GitHub via browser, aprire la cartella da aggiornare o trascinare le sottocartelle dall'interno della cartella estratta. Verificare che GitHub mostri il branch nuovo e i percorsi giusti.
3. Commit sul nuovo branch. Vercel deve creare una Preview; aprire il relativo URL dal pannello Deployments. Tenere le variabili Supabase soltanto in Production per ottenere una preview demo isolata. Non aggiungere credenziali reali alle preview.
4. Collaudare homepage, link, calcolatore, dashboard, apertura di un'anomalia, report, import XML/CSV e duplicati, su desktop e mobile. Verificare che i controlli economici coincidano con la D1.
5. Solo dopo l'approvazione: fare pull request dal branch verso main e unire le modifiche; Vercel ricompila la produzione con le variabili già impostate. Non rieseguire lo script SQL.
6. Dopo l'unione: testare accesso, creazione di un fornitore sintetico, salvataggio, reload e separazione dei workspace su Supabase. Se qualcosa non funziona, ripristinare il deployment precedente da Vercel; non sono stati introdotti cambi di schema.

## Prossime priorità consigliate
- D1.2: personalizzazione anagrafiche, modelli per categoria servizio e import fornitori/contratti, attività assegnabili e scadenzario con promemoria.
- D2: normalizzazione database, ruoli e inviti, controlli server-side, calcolo decimale esatto, test RLS/storage tra due tenant e ripristino, audit indipendente.
- D3: estrazione assistita da AI delle condizioni contrattuali con fonti, conferma dell'utente, confidence e gestione dell'eccezione; import automatizzati solo dopo convalida.
- D4: piloti commerciali con metriche di valore (scostamenti confermati, recuperi effettivi e tempo risparmiato), dominio, email, piani e pagamenti.
