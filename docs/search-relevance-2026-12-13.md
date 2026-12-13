# Poboljšanje relevantnosti pretrage

Zaglavlje i SearchSlider koriste isti SongSearch. Pretraga pri dodavanju u plejlistu koristi isti javni API. Postojeći ID-jevi, URL-ovi, tekstovi i kategorije pesama se ne menjaju.

## Ponašanje

- Najmanje dva uneta znaka, najviše 120 znakova i šest normalizovanih reči. Samostalne crtice i interpunkcija ne računaju se kao reči. Upit ostaje vidljiv onako kako ga je korisnik uneo.
- Kvačice, velika/mala slova, srpska latinica i ćirilica daju iste ključeve pretrage: `Đorđe`, `Djordje` i `Ђорђе`. Normalizacija radi i za ćirilične naslove/imena u bazi.
- Skraćenice sa tačkama (`S.A.R.S.` / `S.A.R.S` / `SARS`), apostrofi i razdvajači između izvođača i naslova normalizuju se samo za pretragu.
- Sve reči moraju da se pronađu u naslovu i/ili izvođaču; može se uneti bilo koji redosled. Zadržano je postojeće traženje delova reči i URL oznaka.
- Tačan naslov, tačan izvođač, početak naslova/izvođača i tačan naslov unutar kombinovanog upita dobijaju prednost nad popularnošću. `Đorđe Balašević – Slovenska` prvo izdvaja `Slovenska`, pa `Slovenska (2)`. Verzije se ne brišu i ne spajaju.
- Ako postoje direktni pogoci, ne dodaju se približni. Tek kada nema direktnih pogodaka pokušavaju se male greške u kucanju (`Hotel Calfornia`, `Zmelja`, `Balasevci`).
- Približni rezultati jasno su označeni u glavnoj pretrazi i pretrazi za plejlistu. Unos se ne prepisuje, a otvara se stvarni naslov iz baze. Ovo nije razumevanje proizvoljnih nadimaka ili slobodno preformulisanih naslova.
- Približno poklapanje dozvoljava do jedne izmene u reči od 4–6 slova, do dve u dužim rečima i najviše dve ukupno. Zamena susednih slova računa se kao jedna izmena. Kraće reči moraju da se poklope direktno. Sve reči ostaju obavezne; SQL sličnost sama nije dovoljna da pesma uđe u rezultat.
- Do 12 javnih rezultata. Direktni SQL upit ograničen je na 60 kandidata; približni na 80. Interna popularnost i ocena greške ne izlaze iz API-ja.
- Ostaju postojeći debounce od 250 ms, otkazivanje starih zahteva, kratkotrajni ograničeni klijentski keš i poruke za grešku/retry. Klik/dodir i strelice/Enter otvaraju rezultat; Escape zatvara listu bez brisanja upita. Oznaka sličnosti ulazi u proračun dostupne visine liste.
- Kada nema rezultata, ostaje postojeći predlog pesme sa bezbedno prenetim naslovom kroz prijavu.

## Baza i privatnost

Nema migracije, novih indeksa, izmene sadržaja ili novog logovanja korisničkih upita. Zadržani su postojeći indeksirani izrazi za skidanje kvačica i četiri trigram indeksa. Posebne grane obrađuju interpunkciju i ćirilicu, bez menjanja postojećih indeksnih definicija.

Približna pretraga koristi već instalirani `pg_trgm`. Šema ekstenzije otkriva se iz PostgreSQL kataloga; ime se proverava pre upotrebe kao SQL identifikator, a svi korisnički unosi ostaju parametri. Ako ekstenzija nije instalirana, direktna pretraga nastavlja da radi. Greška baze ostaje 503.

Približni upit čita javne metapodatke kataloga i zato je skuplji od direktnog. Pokreće se samo nakon praznog direktnog upita, za ograničene reči, i završnu listu proverava ograničena udaljenost reči. Ne učitava tekstove pesama, naloge ili plejliste. Analitika i dalje beleži samo zbir potvrđenih pretraga i onih bez rezultata, bez teksta upita.

## Provera

```sh
npm run test:search
node --test scripts/test-search-indexes.cjs scripts/test-search-analytics.cjs
node scripts/check-search-relevance-db.cjs --ca PUTANJA_DO_CA --plans
```

Poslednja komanda čita stvarnu bazu u `REPEATABLE READ / READ ONLY` transakciji i završava sa ROLLBACK. Proverava SQL/JavaScript normalizaciju, iste ID-jeve za varijante pisma/interpunkcije, rangiranje benda S.A.R.S, tipografske greške, javna polja i opcione planove. Zahteva odgovarajuće javne pesme u pregledanom katalogu; nije generički seed test.

Provera od 13. decembra 2026. nad 11.753 pesme prošla je bez upisa. U pregledanim planovima direktne pretrage koriste postojeće trigram indekse. Merenja iz jedne tople provere: oko 70–120 ms za direktne i 310–400 ms za približne upite, uključujući mrežu između ovog računara i baze; hladni upit je povremeno trajao duže. Ovo nisu vremena celog korisničkog toka niti garancija latencije pri drugom opterećenju.

Lokalna provera stvarnog interfejsa obuhvata ćirilicu, oznaku sličnosti, strelice, Enter, Escape, grešku servisa, praznu listu i prozor od 390 × 480 px. Koristi kontrolisane javne probne podatke; SQL se zasebno proverava nad stvarnom bazom. Fizički mobilni uređaji i Safari nisu testirani.
