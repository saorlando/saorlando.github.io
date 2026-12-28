# Sito di Salvatore Orlando

Sito statico per GitHub Pages. Non richiede compilazione.

## Pubblicare

1. Su GitHub crea un repository **pubblico** chiamato `saorlando.github.io`.
2. Scegli *Add file > Upload files* e trascina il **contenuto** di questa cartella (non la cartella stessa), comprese `assets` e `it`. Conferma con *Commit changes*.
3. In *Settings > Pages* scegli *Deploy from a branch*, ramo `main`, cartella `/ (root)`.
4. Dopo qualche minuto il sito risponde su `https://saorlando.github.io`.

## Aggiornare

- `index.html`: home
- `research.html`: ricerca
- `wr20a-viewer.html`: visualizzatore 3D di WR 20a (copia del file su Zenodo, DOI 10.5281/zenodo.25573634)
- `cv.html`: CV completo; `assets/Salvatore-Orlando-CV.pdf`: versione PDF
- `codes.html`: codici sviluppati
- `publications.html`: pubblicazioni scelte (copia un blocco `<li>` per aggiungerne una)
- `outreach.html` e `it/divulgazione.html`: divulgazione. Modifica sempre entrambe.
- `about.html`: profilo e contatti
- `assets/portrait-cut.webp`: ritratto senza sfondo (apertura della home); `assets/portrait.jpg`: ritratto in About e nella divulgazione
- `assets/supernova.mp4` e `supernova-s.mp4` (telefono): filmato in apertura; `supernova.jpg` e' il suo primo fotogramma

## Aggiungere un modello Sketchfab

Copia un blocco `<div class="era" ...>` e sostituisci `data-model` con l'ID di 32 caratteri in fondo all'indirizzo del modello.

## Il laboratorio (`lab.html` e `it/laboratorio.html`)

`assets/remnant.js` risolve le equazioni di Eulero 2D (gas ideale, gamma = 5/3, unita' adimensionali) sulla scheda grafica del visitatore. Schema MUSCL con limitatore di van Leer, flussi HLLC (HLL negli urti forti), Runge-Kutta a due stadi.

Validazione: tubo di Sod, errore medio sulla densita' 0.0019 con 400 celle; esplosione di Sedov cilindrica, raggio dell'urto entro 0.8% dalla soluzione esatta con 400 x 400 celle; massa ed energia conservate entro 1.1e-7 (relativo) finche' nulla esce dalla griglia.

Non inclusi: geometria 3D, campo magnetico, raffreddamento radiativo, conduzione, particelle accelerate, riscaldamento da Ni. I colori sono illustrativi. Senza WebGL2 compare `assets/remnant.jpg`.

## Immagini delle simulazioni

Ritagli da figure dei tuoi articoli (arXiv:2503.14455, 2504.19896, 2507.20334, 2612.09924), licenza CC BY 4.0. Sono state tolte solo etichette e barre di colore: i crediti sotto le immagini vanno mantenuti.

## Licenze dei font

Archivo e Literata sono distribuiti con SIL Open Font License 1.1.
