# Pretraga pesama

Aktuelna pravila, približna poklapanja i provera baze od 13. decembra 2026. opisani su u [Poboljšanje relevantnosti](search-relevance-2026-12-13.md).

Pocetna strana i SearchSlider koriste isti SongSearch. Postojeci URL-ovi pesama
i vrednosti kategorija ostaju nepromenjeni.

## Ponasanje

- Najmanje 2 znaka; najvise 120 karaktera i 6 normalizovanih reci.
- Sve reci moraju da se pronadju u naslovu i/ili nazivu izvodjaca, bez obzira
  na velika/mala slova. Reci ne moraju biti na pocetku naziva.
- Normalizacija podrzava kvacice, srpsku cirilicu, latinicu i skracenice sa tackama.
  Kada nema direktnih pogodaka, pokusavaju se ogranicene greske u kucanju;
  slicni rezultati su vidljivo oznaceni. Proizvoljni nadimci se ne pogadjaju.
- Tacni naslovi se traze posebno, da ih popularna delimicna poklapanja ne potisnu.
- Do 12 rezultata, iz najvise 60 direktnih ili 80 pribliznih kandidata.
  Relevantnost naziva/izvodjaca i udaljenost reci imaju prednost nad popularnoscu.
- Klijent ceka 250 ms nakon unosa, otkazuje stari zahtev i ignorise kasne odgovore.
  Nedostupna baza nije predstavljena kao prazna lista; postoji poruka i ponovni pokusaj.
- Rezultati se mogu otvoriti klikom/dodirom ili strelicama i Enterom.
  Escape zatvara listu bez brisanja upita. Lista prati slobodan prostor i promene
  visualViewport-a, ukljucujuci raspolozivi prostor uz mobilnu tastaturu.

## Provera

`npm run test:search` proverava logiku na izolovanim probnim podacima i mock bazi.
Ne menja produkcionu bazu i ne dokazuje da je stvarna Supabase veza dostupna.
UI provera obuhvatila je sirine 320, 390, 820 i desktop, simuliran spori odgovor,
gresku, prazne rezultate, duge naslove i nizak prozor od 480 px.
Fizicki Android/iOS uredjaj nije automatizovano testiran.

Stvarna baza se proverava read-only skriptom sa proverenim TLS sertifikatom:
`node scripts/check-search-relevance-db.cjs --ca PUTANJA_DO_CA --plans`.

## Performanse

Nije menjana sema baze niti pokretana SQL migracija. Postojeci pg_trgm indeksi
ostaju u upotrebi; detalji i ranije merenje su u search-indexes-2026-11-12.md.
Priblizna pretraga je skuplja i pokrece se samo posle praznog direktnog upita.

Prisma dokumentacija:
https://docs.prisma.io/docs/orm/v6/prisma-client/queries/case-sensitivity
