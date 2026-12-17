# Moka

[Apri l’app](https://lachiarezza25.github.io/Moka/)

Su iPhone apri in Safari, scegli Condividi, Aggiungi alla schermata Home e attiva Apri come app web. Su Android usa il menu di Chrome e scegli Aggiungi a schermata Home, poi Installa. Inizia a inserire dati dall’icona. Alcuni telefoni separano l’archivio della web app da quello del browser.

## Per iniziare

1. Da Conti imposta il saldo **prima** dei movimenti che registrerai. Usa nomi descrittivi senza numeri di carta.
2. Tocca il + o trascinalo in alto. Inserisci l’importo e salva. Per ripetere una spesa scegli un intervallo e, se serve, una data finale inclusa.
3. Scorri di lato per cambiare mese. Il cerchio accanto alla voce conferma o riapre un pagamento nella data indicata. I movimenti confermati modificano il saldo, anche se datati nel futuro. I trasferimenti sono neutri nel bilancio generale.
4. Tocca una ricorrenza per modificare una sola data o la serie. Modificare la serie cambia anche i pagamenti passati. Per conservare la storia al cambio di importo, termina la vecchia serie e iniziane una nuova.
5. Le quote di ammortamento ripartiscono una spesa già pagata a partire dal mese del pagamento, senza creare altre uscite.

## Dati e condivisione

L’app funziona anche offline dopo il primo caricamento. Il codice su GitHub è pubblico. Le registrazioni restano nella memoria locale del browser, leggibile in chiaro da chi accede al dispositivo e dalle pagine della stessa origine web. Non salvare credenziali, IBAN o dati di carta. Esporta copie cifrate dalle impostazioni. Se elimini i dati del browser o cambi dispositivo potresti perdere l’archivio locale.

Personale, Famiglia e la prova sono indipendenti. Per lavorare insieme selezionate Famiglia su entrambi i dispositivi. Esportate e importate il file .moka dopo le modifiche, comunicando la frase segreta a parte. Oppure attivate il cloud facoltativo.

Per il cloud apri Impostazioni, Collega il cloud e Crea un nuovo cloud. Segui i passaggi in app per un progetto Google Apps Script dedicato con accesso per chiunque e verifica del segreto nello script. Non usare il file cloud.txt senza la configurazione generata dall’app. Per il secondo telefono seleziona lo stesso spazio, copia in privato il codice di accesso dal primo e incollalo nel secondo. Il codice consente lettura e scrittura. Conservane una copia sicura. Disattiva il deployment su Google per revocare l’accesso. I dati scaricati rimangono sui dispositivi.

Il cloud salva solo il contenuto cifrato mediante AES-GCM. Le modifiche a voci diverse si uniscono, sulla stessa voce prevale la modifica più recente secondo l’orologio del telefono. È necessario mantenere orologi corretti. Il servizio dipende dalle quote gratuite di Google. Controlla lo stato di sincronizzazione. Conserva sempre un backup separato.

## Stima fiscale

Solo simulazione per il regime forfettario italiano. Non verifica l’accesso al regime. Per le attività senza previsione si usano gli incassi dell’anno precedente. Coefficienti suggeriti secondo la [tabella ATECO 2007 nel quadro LM](https://infoprecompilata.agenziaentrate.gov.it/portale/documents/d/guest/pf3_istruzioni_2026.pdf#page=45). Aliquote della Gestione Separata per professionisti secondo la [circolare INPS 8/2026](https://www.inps.it/content/dam/inps-site/it/scorporati/circolari-e-messaggi/2026/02/Circolare_15153/Allegati/16573_Circolare-numero-8-del-03-02-2026.pdf#page=9). Per altre gestioni e annualità inserisci manualmente i contributi. Conferma sempre il dovuto con chi segue la dichiarazione.

## Sviluppo

Usa Node 22 o successivo. Installa con `npm ci`, verifica con `npm test` e genera `docs` con `npm run build`. GitHub Pages pubblica la cartella docs del ramo main.

