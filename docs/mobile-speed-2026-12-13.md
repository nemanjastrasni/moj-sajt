# Mobilna brzina: merenje i manje fotografije izvođača

Osnova: `c7390fb`. Izmerene su javne stranice postojećim `scripts/measure-site.cjs`, uz odvojene lokalne probe kataloga i izvođača. Svaka navigacija ima nov anonimni kontekst i isključen keš pregledača. Mobilni profil je 390 × 844 px, 1,6 Mbps, 150 ms i CPU 4×. Stanje serverskog keša nije kontrolisano. Ovo nisu rezultati stvarnog telefona, Lighthouse ocene ili terenski INP.

## Potvrđena izmena

Zanin portret na `/pesme/domace/zana` prikazan je široko 120 px, a preuzimao je YouTube `maxresdefault.jpg` od 1280 × 720 px i **109.055 bajtova**. Isti kadar u `mqdefault.jpg` ima 320 × 180 px i **14.892 bajta**, odnosno **86,3% manje podataka za tu sliku**. Obe adrese su proverene: HTTP 200 i navedene stvarne dimenzije.

`responsiveArtistImage` sada prepoznaje samo HTTPS adresu oblika `https://i.ytimg.com/vi/VIDEO_ID/maxresdefault.jpg`, sa ID-em od 11 dozvoljenih znakova i bez query/hash delova. Za portrete i pločice nudi pošteno označene kandidate 320w i 1280w uz postojeći `sizes`. Pregledač bira prema stvarnoj širini i gustini ekrana; na gušćim ili većim prikazima i dalje može preuzeti original. Avatari od 40 px nude samo 320w. Ne pretpostavljamo da drugi spoljni serveri imaju manje verzije.

Original ostaje rezervni izvor ako manja slika ne uspe. Ako ni original ne uspe, ostaju postojeći inicijali. Pregledani lokalni portreti, njihove datoteke/manifeste, izvor u bazi, krediti i ostale spoljne fotografije nisu menjani. Nema nove biblioteke, proxy servisa ili migracije.

## Merenja pre objave

| Javna stranica | Mobilni LCP u zabeleženim probama | CLS |
| --- | --- | --- |
| Početna | 1,05 s | 0 |
| Dodirni mi kolena — Zana | 0,90 s | 0,0067 |
| Katalog do četiri akorda | 0,86 / 0,96 / **6,06** / 1,18 s | 0,0001 |
| Zana — izvođač | 1,72 / 0,95 s | 0 |

Ovo su pojedinačne probe, bez tvrdnje da predstavljaju prosek svih poseta. Dve početne probe pogrešne putanje `/izvodjaci/domace/zana` vratile su 404 i isključene su iz tabele; ispravna putanja je potvrđena kroz vidljivu navigaciju.

Kod sporijeg kataloga prvi bajt je stigao za 67 ms, ali je završetak HTML-a bio tek za 5.498 ms; FCP i LCP su bili oko 6.064 ms. TTFB sam zato ne pokazuje vreme čekanja na sadržaj. Ostali uzorci kataloga bili su znatno brži. Nisu zabeležene JavaScript greške ili neuspešni GET/HEAD zahtevi u navedenim probama. Prisustvo i ostali POST zahtevi bili su blokirani tokom automatizovanog merenja.

Odvojena read-only provera baze našla je **11.754 pesme i 11.754 važeće sačuvane procene**, bez nedostajućih procena. Upit plana je izmerio približno 77 ms izvršavanja u PostgreSQL-u. Poziv stvarnog koda za izgradnju kataloga, preko read-only adaptera i bez Next keša, trajao je 709 ms (495 ms čitanje metapodataka), a odabir stranice još 20 ms. Indeks ima oko 720 KB base64 podataka. To ne potvrđuje uzrok sporog produkcionog uzorka i nije merenje istog serverskog procesa.

Povremeno duže čekanje kataloga ostaje nalaz za dalje profilisanje u produkciji. U ovom prolazu nije proglašeno rešenim, niti je menjano trajanje keša ili ponašanje muzičke obrade bez dokaza da bi time problem bio otklonjen. Izmena fotografija ne ubrzava katalog bez fotografija.

## Provere

- 11 testova za fotografije izvođača i responsive HTML; dva nova proveravaju podržani YouTube oblik, kandidate, očuvanje originala i granice za druge adrese.
- Ukupno 33 uspešna testa sa dodatnim proverama keša i čitanja kataloga/izvođača bez inicijalizacije muzičkog parsera.
- TypeScript, ciljani ESLint i `git diff --check` prolaze.
- Izolovana lokalna stranica sa stvarnim komponentama u pregledaču na 390 px: isti okvir i kadar pre/posle, stvarno izabran `mqdefault.jpg`, uspešan povratak na original kada manja slika vrati 404 i inicijali kada oba izvora vrate 404.
- Na javnoj stranici ručno su provereni otvaranje/zatvaranje mobilnog menija, transpozicija i vraćanje originala, rezultati pretrage „zana“ i otvaranje izvođača. Ova provera ponašanja nije brojčano merenje INP-a.

Proizvodni oglasi, nalozi i pesme nisu menjani. Nisu pokrenuti commit, push ili deploy. Posle vlasnikovog deploya proveriti izbor slike na javnom izvođaču; ukupno ubrzanje stranice tek tada može da se meri pod istim uslovima. Lokalne sirove probe su u `work/mobile-speed-2026-12-13` ovog radnog prostora i nisu deo repozitorijuma.
