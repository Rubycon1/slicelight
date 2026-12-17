# Slicelight

Z videa udělá v prohlížeči klip s popiskem. Ořízněte ho, vyberte výřez na střed a stáhněte výsledek i se zvukem. Vybrané soubory zůstávají na vašem zařízení.

## Vyzkoušení

Spusťte v této složce `python3 -m http.server 8000` a otevřete [localhost](http://localhost:8000) v aktuálním Chrome. Není potřeba žádné sestavování ani balíčky. Pokud otevřete HTML soubor přímo, použijte **Otevřít video** a vyberte přiložené `ridge.mp4`, než začnete exportovat.

Zkuste svislý formát, nastavte Začátek na 1 sekundu a Konec na 4 sekundy a popisek posuňte nahoru. Stiskněte **Exportovat klip** a nechte kartu zobrazenou. Prohlížeč nahrává v reálném čase. Přesnost časování a snímková frekvence závisí na výkonu zařízení. Chrome obvykle uloží WebM. Jiné prohlížeče mohou použít MP4 nebo nahrávání vůbec nepodporují.

## Instalace do PC nebo telefonu

Slicelight je PWA, takže si ho lze nainstalovat přímo z prohlížeče a používat i bez připojení. Funguje na `https://clipper.digital-studio.cz` (nebo na localhostu).

- **PC (Chrome, Edge):** v adresním řádku klikněte na ikonu instalace, nebo v aplikaci na **Nainstalovat aplikaci**. Přibude samostatná ikona a okno bez adresního řádku.
- **Android (Chrome):** menu ⋮ → **Přidat na plochu** / **Nainstalovat aplikaci**.
- **iPhone a iPad (Safari):** Sdílet → **Přidat na plochu**. Safari nenabízí instalační výzvu, aplikace na to upozorní textem.

Po prvním načtení si service worker (`sw.js`) uloží soubory do mezipaměti, takže se aplikace otevře i offline. Po aktualizaci na serveru se nová verze načte při nejbližším připojení.

## Přizpůsobení

1. V `index.html` změňte výchozí popisek, barvu a název ukázkového souboru. `ridge.mp4` nahraďte krátkým videem se stejným názvem.
2. V `editor.js` funkce `draw` nastavuje písmo, pozice popisku a výřez na střed. Náhled i export používají stejný canvas.
3. Barvu akcentu a panelů změňte na začátku `style.css`.

Přiložená animace a syntetizovaný zvuk vznikly pro tento projekt.
