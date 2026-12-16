# GitarAkordi: tehnički SEO, GEO i performance — 16.12.2026.

Osnova: commit `3037046a2ac29f5e4fd05625e639d28eccbf993f` repozitorijuma `nemanjastrasni/moj-sajt`. Izmene su lokalne, na grani `codex/seo-geo-performance-2026-12-16`. Nisu izvršeni commit, push, deploy, migracije niti izmene podataka u bazi. Nisu instalirane biblioteke ili uvedeni servisi.

Ocena predloženog pristupa: **9/10**. Prioriteti su dobro postavljeni; ocene alata treba tumačiti kroz stvarni sadržaj i merenja, posebno zbog pogrešnih Product klasifikacija i zaustavljenog crawl-a.

## 1. Šta je pronađeno

### Jezik i alternativne verzije

`app/layout.tsx` je za sve rute emitovao `<html lang="sr-Latn">`. `app/en/layout.tsx` je dodavao samo unutrašnji `<div lang="en">`, što ne menja jezik HTML dokumenta. Klijentski inicijalizator je zatim menjao DOM, pa je JavaScript mogao da prikrije grešku prilikom ručne provere.

Registar prevoda sadrži 12 statičkih engleskih URL-ova i osam posebno pregledanih biografija. Postojeće funkcije već ograničavaju hreflang na te parove. Canonical domen je `https://www.gitarakordi.com`; `x-default` opravdano pokazuje na srpsku verziju odgovarajućeg sadržaja.

### Veličina izvora

`/wiki-izvori` je prikazivao sve izvore u jednom odgovoru. Veliki deo odgovora predstavlja i inline RSC/Flight zapis serverskog stabla. Nije pronađeno eksplicitno prosleđivanje kompletnog kataloga kao posebnog klijentskog JSON objekta; ponavljanje serverskog stabla u Flight zapisu je normalan deo App Router protokola. Ispravka zato ograničava količinu prikazanog sadržaja.

Wiki izvor već ima Data Cache i ISR od 1.800 sekundi. Administratorske izmene već pokreću invalidaciju. Foto izvori su statički, ali je i njihov kompletan katalog bio veliki.

Otkrivena je dodatna greška spajanja: kada izmenjena biografija više ne odgovara hash-u izvora u bazi, odsustvo polja u rezultatu nije brisalo raniju atribuciju nasleđenu iz ugrađenog manifesta. To je moglo ostaviti zastareli izvor u zbirnom prikazu.

### Ahrefs dokazi i granice

Dostavljeni TSV/CSV izvozi sadrže 147 navodnih Product problema, 28 Article problema u dva izvoza, 389 potencijalnih orphan URL-ova, 27 kratkih meta opisa, 61 dug naslov i 32 spore stranice. Screenshot dodatno prikazuje dva duga opisa, 12 jezičkih neusaglašenosti, 11 sporih AI odgovora i osam slabije povezanih stranica. Brojevi su veći od nekih preliminarnih zbirova. Dva Article izvoza nisu dva nezavisna skupa problema.

Pesme i dijagrami akorda nisu proizvodi. Ahrefs klasifikaciju tih stranica kao Product ne treba slediti. Slično tome, pesma koja je automatski svrstana u Article treba MusicComposition, a ne izmišljeni članak.

Screenshot crawl-a označen je sa **Stopped**. Potencijalni orphan nalaz zato nije dokaz da svih 389 URL-ova nema stvarne interne veze. Kod već prikazuje A–Z navigaciju, liste izvođača i serverske linkove ka pesmama. To je provereno regresionim testovima; kompletan produkcioni graf svih pesama nije ponovo skeniran.

### Upiti, privatnost i hosting

| Oblast | Postojeće ponašanje i zaključak |
|---|---|
| Kategorije | Deljeni javni indeks, keš 300 s; relacije se učitavaju grupno. Nije pronađen petlja-upit po izvođaču. Hladan indeks može biti skup; stvarni SQL plan nije dostupan. |
| Generisane plejliste | Deljeni kompresovani indeks javnih metapodataka 1.800 s, stranice po 50 zapisa, postojeće procene akorda i selektivni fallback za promenjene izvore. Nema razloga ponovo parsirati ceo katalog na svakom zahtevu. |
| Pesme i izvođači | React request memoizacija i ograničeni javni keševi od 60 s. Metadata i sadržaj ponovo koriste isti rezultat. Limiti 128 pesama / 64 izvođača nisu povećavani. |
| Biografije | Javne kartice se keširaju; provera postojanja sadržaja trenutno čita i tekst/disografiju pri osvežavanju indeksa. Bez stvarnih planova i sadržaja nije uvedena rizična zamena SQL agregacijama. |
| Wiki izvori | Jedan zajednički grupni upit na hladnom Data Cache-u; nove stranice koriste isti rezultat, bez upita po prikazanom izvođaču. Ukinut je nepotrebni `SELECT p.*`. |
| Korisničke liste | Pristup, vlasništvo i podešavanja ostaju u dinamičkoj grani. Javni ItemList se generiše samo iz javnog kataloga. Nije uveden javni CDN keš privatnih odgovora. |

425 eksplicitnih preusmeravanja u repozitorijumu nema međusobni lanac. Prijavljeni lanac `http://gitarakordi.com → https://gitarakordi.com → https://www.gitarakordi.com` nastaje na nivou domena/hostinga, pre aplikacionog koda. Postojeći domen i potrebna trajna preusmeravanja ostaju sačuvani.

## 2. Šta je ispravljeno

- Uvedeni su odvojeni root layout-i: `app/(sr)/layout.tsx` i `app/en/layout.tsx`, sa zajedničkim `DocumentShell`. Serverski HTML dobija ispravan jezik bez čitanja request header-a i bez pretvaranja svih javnih stranica u SSR. Route group `(sr)` nije deo URL-a. Prelazak između root layout-a podrazumeva punu navigaciju između jezika, prema Next.js modelu.
- Wiki i foto izvori podeljeni su na stranice od 40 izvođača. Dodati su stabilni URL-ovi za pojedinačne atribucije. Sve revizije, veze ka istoriji autora, licence, opisi izmena i identifikatori ostaju dostupni. Stari fragmenti `#artistId` rešavaju se malim klijentskim adapterom; fragment ne stiže serveru. Nove veze vode direktno na izvor.
- Wiki paginacija koristi putanju, ne query parametar, i zadržava ISR 1.800 s. Foto stranice ostaju statičke ili se statički generišu pri prvom zahtevu. Invalidacija posle administratorskih izmena sada obuhvata i oba obrasca novih wiki ruta. Regresioni test izvršava stvarne admin handlere uz izolovanu bazu u memoriji.
- Zastarele manifest atribucije sada se eksplicitno brišu iz kombinovanog rezultata kada hash više ne odgovara. Verzija ključa wiki Data Cache-a povećana je na v2.
- Dopunjeni su WebSite/Organization, WebPage, BreadcrumbList, MusicComposition, MusicGroup/Person, MusicAlbum, Article i javni ItemList podaci tamo gde odgovaraju sadržaju. Izvođač nije proglašen kompozitorom. Datumi izdanja koriste samo poznate godine; neodređeni i višestruki datumi nisu pretvoreni u jedan izmišljeni datum. Albumi koriste i HTML `<time>`.
- Nisu dodati Product, izmišljeni autori, ocene, recenzije, datumi nastanka ili tvrdnje o pravnom statusu izdavača.
- Centralizovani su opisi relevantnih odredišnih stranica i ograničavanje predugačkih opisa na granici reči. Poboljšani su opisi pesama, izvođača preko postojećih SEO funkcija, kategorija, plejlista, vodiča, skala, škole, štimera i engleskih verzija. Kod dugih naslova pesama izostavlja se dodatni naziv sajta u `<title>`, uz očuvanje kompletnog naslova i izvođača.
- Kategorije sada imaju kontekstualne veze ka svojim Top 50 stranicama. Javne plejliste međusobno povezuju svih pet nivoa težine i zadržavaju izabranu kategoriju. Prefetch je isključen za te i nove izvore. Postojeći serverski canonical linkovi pesama i funkcionalni kontekst povratka u plejlistu ostaju sačuvani.
- Uklonjen je ugnježdeni `<main>` na javnom hub-u plejlista. Postojeće CSS deklaracije nisu menjane. Nove navigacije koriste postojeće klase; nije rađen redizajn.
- Dodat je lokalni `scripts/seo-audit.cjs`, bez novih zavisnosti i bez automatskog pristupa bazi. Produkcioni HTTP crawl nije dozvoljen u toj skripti.

## 3. Promenjeni fajlovi

Glavni fajlovi:

- `app/components/DocumentShell.tsx`, `app/(sr)/layout.tsx`, `app/en/layout.tsx` i premeštene srpske rute.
- `lib/artistWikiServer.ts`, `lib/wikiCreditsCache.ts`, `lib/seo/credits.ts`.
- `app/components/WikiCredits.tsx`, `PhotoCredits.tsx`, `CreditsPagination.tsx`, `LegacyCreditAnchor.tsx`, `ArtistWikiCredit.tsx`, `ArtistPhotoCredit.tsx` i nove source rute.
- `lib/seo/metadata.ts`, `descriptions.ts`, `content.ts`, `playlistContent.ts`, `structured-data.ts`.
- `app/components/PageSchema.tsx`, `Breadcrumbs.tsx`, `ArtistDiscography.tsx`, `DiscographyTable.tsx`, `PlaylistCatalog.tsx` i odgovarajuće javne stranice.
- `scripts/seo-audit.cjs`, `scripts/test-seo-system.cjs`, postojeći testovi, `package.json` i `.gitignore`.

Puni spisak promena i premeštanja isporučen je u `PROMENJENI-FAJLOVI.txt`. Veliki broj fajlova potiče od premeštanja u route group; premeštanje administratorskih i privatnih ruta nije promena njihovih javnih URL-ova ili prava pristupa. Nijedna pesma, biografija, fotografija ili baza nije obrisana.

## 4. Provere i merenja

### Testovi i build

- Početni kompletan paket: 1.078 testova; 1.070 prolazi, šest neuspeha, dve preskočene provere. Neuspehi su već postojali pre izmena: nov broj skala i `lastmod` očekivanja, dodatna admin Ads stavka, keširanje pregleda i zastareli router mock-ovi za javne linkove.
- Završni paket: 1.086 testova; 1.084 prolazi, bez neuspeha, dve preskočene provere. `npx tsc --noEmit` prolazi. Testovi sa potrebnom stvarnom bazom nisu pokretani.
- Čist production build bez testne zamene prolazi kompilaciju/proveru tipova, pa staje na `/wiki-izvori`: nema `DATABASE_URL`. Isto ograničenje postojalo je pre izmena. Greška nije sakrivena fallback-om ili prisilnim dinamičkim renderovanjem.
- Za proveru kompletnog production renderovanja napravljen je poseban **manifest-only QA build**, sa blokiranim svim pristupom bazi. On koristi već podržanu granu za odsutnu opcionu tabelu izvora. Ta testna zamena nije deo patch-a i ne sme biti deploy-ovana. Njegov prolaz nije dokaz prolaza sa pravom Supabase bazom.
- Test sa 1.600 probnih wiki zapisa proverava potpunost svih atribucija i ograničenje od 40 po stranici. Foto test proverava sve 629 objavljenih zapisa.
- Provere u Chromium-u potvrđuju jezik, naslove i stare wiki/foto fragment linkove, bez JavaScript grešaka. Dozvoljeni su samo lokalni GET/HEAD zahtevi; pokušaji upisa iz klijentskih komponenti su blokirani.

### Uporediv lokalni uzorak

Isti checked-in manifest pre i posle: 135 wiki izvođača i 629 foto kredita. To je manji skup od produkcionog wiki sadržaja iz baze. Brojevi su nekompresovani kompletni HTML odgovori, uključujući inline RSC.

| Ruta | HTML pre | HTML posle | Inline Flight pre → posle | TTFB prvi zahtev pre → posle | TTFB ponovljen pre → posle |
|---|---:|---:|---:|---:|---:|
| `/wiki-izvori` | 531.252 B | 205.360 B | 299.480 → 109.459 B | 51,3 → 45,9 ms | 12,7 → 11,7 ms |
| `/foto-izvori` | 1.340.721 B | 145.522 B | 797.994 → 76.123 B | 26,2 → 9,4 ms | 12,9 → 4,6 ms |

Obe nove početne stranice su ispod ciljanih 500 KB. Ovo nisu poređenja sa Ahrefs produkcionih 2.559.178 B: lokalni i produkcioni skup izvora nisu isti. Ne tvrdi se nova produkciona TTFB vrednost niti nova Ahrefs ocena.

Lokalna kontrola 72 statička HTML artefakta prijavljuje nula grešaka i tri upozorenja: jedan duži opisni engleski naslov i dva kraća opisa sistemskih/neindeksiranih stranica. Poseban uzorak od 24 javne rute, svaka sa prvim i ponovljenim zahtevom, i statičkog XML sitemap-a nema SEO grešaka; nepotpuno uhvaćeni hreflang parovi označeni su kao neprovereni umesto kao nepostojeći.

Poseban lokalni uzorak novih ISR ruta zabeležio je `MISS → HIT`: wiki strana 2 približno 41,8 → 5,7 ms; pojedinačni wiki izvor 14,6 → 3,4 ms. To su opažanja jednog lokalnog zahteva i ponavljanja, sa već dostupnim manifestom, a ne merenje hladnog Supabase upita ili platformskog cold start-a.

JSON-LD dodaje mali broj bajtova nekim drugim stranicama. Tvrdnja da nijedna pojedinačna stranica neće dobiti ni jedan bajt bila bi netačna. Najveće stranice imaju znatno manje odgovore; nisu dodati background poslovi, novi upiti po izvođaču, veći postojeći memorijski limiti ili novi servisi. Produkcioni CPU, RAM, bandwidth i broj upita nisu izmereni i ne postoji dokaz apsolutne nulte promene tih metrika.

### Sitemap, robots i statusi

Zadržani su postojeći sitemap batch-evi od 1.000 zapisa, canonical domen, izuzeci za preusmerene/urednički isključene pesme, ETag/304 i retryable 503 pri grešci baze. `lastmod` nije popunjen današnjim datumom: koriste se poznate izmene statičkog sadržaja i pregledanih biografija. Za pesme ne postoji pouzdan datum svake sadržajne izmene, pa nije izmišljen.

Robots wildcard pravilo dozvoljava javne stranice legitimnim pretraživačima i AI search botovima. Privatne, administratorske i većina API ruta ostaju isključene; preview okruženje ostaje noindex. Nije uvodeno zaobilaženje tih zabrana za AI botove.

Nove paginirane i pojedinačne source stranice imaju canonical i obične serverske linkove sa indeksa. Njihovo otkrivanje ne zahteva dodavanje novih pojedinačnih DB upita sitemap-u. Celokupnost stvarnog kataloga u XML-u nije mogla biti ponovo upoređena bez baze ili njenog javnog izvoza.

## 5. Šta ostaje nerešeno

1. **Stvarni Supabase i hosting.** Nema lokalnog/test `DATABASE_URL`, read-only pristupa planovima upita ili metrika hostinga. Nisu merene kategorije, generisane plejliste i pojedinačne pesme uz stvarnu bazu. Potrebni su čist build u odgovarajućem okruženju i ograničena merenja reprezentativnih ruta; nema dokaza da su Ahrefs odgovori od 2–8 s rešeni.
2. **Indeksi.** Postojeći schema/SQL fajlovi su pregledani. Bez `EXPLAIN` i stvarnog kataloga indeksa nisu dodavani indeksi napamet niti pokretane migracije. Postojeće read-only inspekcione skripte mogu se koristiti u opremljenom okruženju.
3. **HTTP/apex lanac.** Hosting treba da šalje HTTP apex direktno na HTTPS www, uz očuvanje putanje i query string-a. Promena na hostingu nije izvršena. Aplikacioni redirect-i nisu uklonjeni radi lažnog poboljšanja ocene.
4. **Orphan i potpuni sitemap audit.** Dostavljeni crawl je zaustavljen. Svih 389 nalaza treba uporediti sa kompletnim javnim snapshot-om i lokalnim renderom; nije opravdano menjati 389 URL-ova ili dodavati nasumične linkove.
5. **Dinamički katalog.** Lokalna audit skripta podržava kompletan javni snapshot, ali takav svež snapshot nije dostavljen. Izveštaji jasno označavaju neproverene dinamičke podatke. Provere nisu predstavljene kao audit svih 13.000+ produkcionih pesama.
6. **Preostala upozorenja.** Duži opisni naslovi nisu nasilno sečeni ako bi se izgubilo značenje. Neindeksirane sistemske stranice mogu zadržati kraći opis. Ahrefs Product upozorenja treba tretirati kao pogrešnu klasifikaciju.

Ovo je završena lokalna izmena i proverljiv paket za pregled, uz navedena okruženjska ograničenja. Nije potvrđeno da je produkcija optimizovana niti da je deploy već spreman bez završne provere sa bazom.

## Lokalna SEO kontrola

Podrazumevano se čitaju izvorne rute i postojeći `.next/server/app` HTML fajlovi. Skripta ne šalje mrežne zahteve i ne otvara bazu.

```powershell
npm run audit:seo
```

Ahrefs TSV/CSV se čita i kada ima multiline ćelije. `--html` prihvata direktorijum sa sačuvanim HTML/XML fajlovima i opcionim `capture.json` transportnim podacima. `--skip-build` izostavlja postojeće build artefakte.

```powershell
npm run audit:seo -- --ahrefs "C:\putanja\do\izvoza"
```

Za ceo katalog koristi se lokalni JSON oblika `{ "songs": [{ "title", "slug", "lyrics", "artist": { "name", "slug", "category" } }], "artists": [{ "name", "slug", "category", "bio", "bioShort", "discography" }] }`. To treba da bude javni snapshot, bez korisnika, naloga, privatnih lista i podešavanja. Rezultat ne prepisuje izvorne podatke.

```powershell
npm run audit:seo -- --catalog "C:\putanja\public-catalog.json"
```

Za lokalni server može se zadati tekstualni fajl sa javnim putanjama, po jedna u redu. Zahtevi se šalju redom, sa jednim ponavljanjem, bez cookie-ja i praćenja preusmeravanja. Prihvata se samo loopback origin; produkcioni domen skripta odbija.

```powershell
npm run audit:seo -- --base-url http://127.0.0.1:3000 --routes "C:\putanja\routes.txt"
```

Proveravaju se metapodaci, server HTML jezik, canonical/hreflang reciprocitet dostupnog uzorka, JSON-LD, H1, interni linkovi dostupnog uzorka, statusi, sitemap XML, datumi i eksplicitni redirect lanci. Skripta ne zamenjuje puni Schema.org validator i ne može da dokaže činjenice koje nisu u podacima.

## Primarni tehnički izvori

- [Next.js 15: Pages and Layouts](https://nextjs.org/docs/15/app/api-reference/file-conventions/layout)
- [Next.js 15: unstable_cache](https://nextjs.org/docs/15/app/api-reference/functions/unstable_cache)
- [Next.js 15: revalidatePath](https://nextjs.org/docs/15/app/api-reference/functions/revalidatePath)
- [Schema.org MusicGroup](https://schema.org/MusicGroup), [MusicComposition](https://schema.org/MusicComposition), [MusicAlbum](https://schema.org/MusicAlbum)
