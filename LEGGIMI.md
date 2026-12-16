# Sito del Convegno congiunto ADM · AIAS

Sito statico in stile "tavola tecnica", pubblicato gratis con **GitHub Pages**.
Tutti i testi, le date, le quote e il programma sono in **un solo file**: `_data/contenuti.yml`.

---

## 1. Pubblicarlo (una volta sola, circa 10 minuti)

1. Crea un account gratuito su <https://github.com> (se non ce l'hai).
2. In alto a destra: **+ › New repository**.
   - Nome: per esempio `convegno-adm-aias`
   - Visibilità: **Public** (GitHub Pages gratuito richiede un repository pubblico)
   - Clicca **Create repository**.
3. Nella pagina del repository vuoto clicca **uploading an existing file**.
   Trascina **il contenuto** della cartella `sito` (non la cartella stessa: devono comparire `index.html`, `_config.yml`, `_data`, `_layouts`, `assets`…), poi **Commit changes**.
4. Vai su **Settings › Pages**.
   - Source: **Deploy from a branch**
   - Branch: **main**, cartella **/ (root)** › **Save**.
5. Dopo 1–2 minuti il sito è online all'indirizzo
   `https://TUO-NOME-UTENTE.github.io/convegno-adm-aias/`
   (lo trovi scritto in cima alla pagina Settings › Pages).

## 2. Modificare i contenuti (ogni volta che serve)

1. Nel repository apri `_data/contenuti.yml`.
2. Clicca l'icona della **matita** (Edit this file).
3. Cambia i testi **dentro le virgolette**. Non togliere gli spazi a inizio riga.
4. Clicca **Commit changes**. Il sito si aggiorna da solo in circa un minuto.

Esempi:

```yaml
  date: "12–14 settembre 2027"
  sede: "Politecnico di Bari"
```

Se dopo una modifica il sito non si aggiorna, guarda la scheda **Actions** del repository:
una croce rossa indica quasi sempre una virgoletta o uno spazio mancante nel file.

## 3. Temi

Il sito ha tre aspetti, che i visitatori cambiano con il pulsante **VISTA** nella barra del menu
(la scelta viene ricordata): **Blueprint** (fondo blu), **Drawing** (bianco), **CAD** (nero e verde),
**Heatmap** (bianco con mappa di tensione stile FEM nella home, che si accende dove passa il mouse; codice in `assets/heatmap.js`).
In tutte le viste la mesh della home si piega attorno a un foro che segue il mouse; solo in Heatmap compare anche la mappa colorata.
Il sito si apre in **Heatmap**; quello iniziale si sceglie in `contenuti.yml` alla voce `tema_predefinito`.

## 4. Immagini

- **Foto della sede**: carica il file in `assets/img` (Add file › Upload files) e scrivi in `contenuti.yml`
  `foto: "assets/img/nome-file.jpg"`.
- **Loghi espositori**: caricali in `assets/espositori` e aggiungi una riga in `espositori › elenco`:
  ```yaml
  elenco:
    - { nome: "Azienda", logo: "assets/espositori/azienda.png", link: "https://www.azienda.it" }
  ```

## 5. Moduli esterni

Registrazione e invio sommari puntano a moduli esterni (Google Form, EasyChair, Indico…).
Incolla gli indirizzi in `contenuti.yml` alla voce `link`.

## 6. Dominio personalizzato (facoltativo)

In **Settings › Pages › Custom domain** puoi usare un indirizzo tipo `convegno.associazioneadm.it`.
Va aggiunto un record DNS (CNAME verso `TUO-NOME-UTENTE.github.io`) da chi gestisce il dominio.

## Struttura dei file

| File | A cosa serve | Si modifica? |
|---|---|---|
| `_data/contenuti.yml` | Tutti i testi, le date, le quote | **Sì** |
| `assets/img`, `assets/espositori` | Immagini e loghi | Sì (caricando file) |
| `index.html`, `info.html`, … | Struttura delle 7 pagine | Solo per cambiare l'impaginazione |
| `_layouts/default.html` | Testata, menu, righelli, piè di pagina comuni | Raramente |
| `assets/style.css` | Grafica (linee, caratteri, tratteggio del menu) | Raramente |
| `assets/logo.svg` | Logo vettoriale da usare anche altrove | No |
