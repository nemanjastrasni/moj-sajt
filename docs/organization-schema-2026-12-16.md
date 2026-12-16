# Organization JSON-LD — GEOFast dopuna, 16.12.2026.

Pročitan je kompletan [GEOFast plan](https://trygeo.fast/x/xJe6KF7Bp6/plan.md?task=add-organization-schema), 1.936 bajtova Markdown-a. Izveštaj tretiran je kao dokaz i preporuka; njegov POST za ponovnu produkcionu analizu nije pokrenut. Nisu izvršeni push, deploy ili izmene baze.

## Nalaz

Ograničena provera produkcione početne stranice potvrdila je HTTP 200 i postojeći WebSite JSON-LD bez Organization/publisher. Na početnoj, kontakt i About stranici nisu pronađene adrese društvenih profila. Prethodna lokalna SEO izmena već je dodala osnovni Organization kao ugrađeni publisher, ali bez logotipa, opisa i profila; time zahtev nije bio potpuno rešen.

Posle prethodne lokalne reorganizacije ne postoji `app/layout.tsx`: srpski root je `app/(sr)/layout.tsx`, engleski `app/en/layout.tsx`, a zajednički serverski dokument `app/components/DocumentShell.tsx`. Organization je zato dodat na stvarno zajedničko mesto.

## Izmena

U svakom serverski generisanom dokumentu sada postoji jedna definicija:

```json
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": "https://www.gitarakordi.com/#organization",
  "name": "GitarAkordi",
  "url": "https://www.gitarakordi.com/",
  "logo": "https://www.gitarakordi.com/brand/gitarakordi-guitar.svg",
  "description": "Akordi za gitaru i tekstovi zabavnih, narodnih i stranih pesama. Pronađi pesmu, promeni tonalitet i sačuvaj svoj repertoar u plejlisti.",
  "sameAs": [
    "https://www.instagram.com/gitarakordi/",
    "https://www.facebook.com/gitarakordi/",
    "https://www.tiktok.com/@gitarakordi"
  ]
}
```

Sva tri profila potvrdio je vlasnik u ovom razgovoru. Nisu nagađani iz naziva brenda niti zamenjeni OAuth/share adresama. Ne tvrdi se da su platforme nezavisno potvrdile vlasništvo ili dale verifikacionu oznaku.

Upotrebljen je postojeći zvanični logotip, bez kreiranja nove slike ili promene prikaza. Njegov trajni URL vraća HTTP 200, `image/svg+xml`, a sadržaj odgovara lokalnom odobrenom SVG-u dimenzija 1578 × 534. Izbegnut je build hash iz GEOFast predloga `icon.svg?...`.

WebSite i postojeći Article publisher koriste samo referencu:

```json
{ "@id": "https://www.gitarakordi.com/#organization" }
```

Raniji ugrađeni Organization publisher zamenjen je tom referencom, pa dodatna puna definicija nije ostala u početnoj stranici ili člancima. Postojeći WebSite i ostali strukturirani podaci su sačuvani. JSON-LD se renderuje direktno u serverskom layout-u preko postojećeg bezbednog serializer-a, pre klijentskih provider-a; ne zavisi od hidracije.

## Promenjeni fajlovi u ovoj dopuni

1. `lib/seo/organization.ts` — centralni, potvrđeni opis, logotip i profili.
2. `lib/seo/structured-data.ts` — potpuni Organization i zajednička publisher referenca.
3. `app/components/DocumentShell.tsx` — jedna serverska definicija za oba root layout-a.
4. `scripts/test-seo-system.cjs` — provera stvarnih polja, obe jezičke verzije i odsustva duplikata.
5. `docs/organization-schema-2026-12-16.md` — ovaj izveštaj.

Dizajn, navigacija, sadržaj pesama, funkcionalnosti, URL-ovi i baza nisu menjani. Nisu instalirane biblioteke ili uvedeni upiti ka Supabase-u.

## Provere

- Kompletan lokalni paket: **1.087 testova; 1.085 prolazi, nula neuspeha, dve preskočene provere**. Testovi koji zahtevaju stvarnu bazu nisu pokretani.
- `npx tsc --noEmit`: prolazi.
- Čist `npm run build`: kompilacija i provera tipova prolaze; prerender `/wiki-izvori` staje jer nema `DATABASE_URL`, kao i pre ove dopune.
- Poseban production build sa ranije korišćenim manifest-only QA podacima: prolazi. QA zamena blokira bazu, nalazi se van repozitorijuma i nije deo patch-a. Ovo nije tvrdnja da je završen build sa stvarnom bazom.
- Pregled sirovog build HTML-a, bez izvršavanja JavaScript-a: **64 dokumenta sa uspešnim statusom, svaki sa tačno jednom Organization definicijom**. `/` i `/en` imaju po jedan WebSite sa ispravnom publisher referencom. Provereni su svi navedeni Organization podaci i sva tri `sameAs` URL-a. Redirect i ugrađena 404 stranica nisu tretirani kao uspešni sadržajni dokumenti.
- Lokalni SEO audit 72 HTML artefakta: nula grešaka, tri ranije poznata upozorenja koja nisu vezana za Organization.

Produkcija još nije izmenjena. GEOFast re-check ima smisla tek nakon objave; nije obećan rast AI citiranja ili konkretne ocene. Sama GEOFast preporuka navodi mali uticaj i ne tvrdi dokazani efekat na AI citate.

## Isporuka

`ORGANIZATION-DOPUNA.patch` namenjen je kopiji koja već sadrži prethodni lokalni SEO paket. `GITARAKORDI-SEO.patch` je osvežen kao objedinjeni patch prema početnom commitu `3037046a2ac29f5e4fd05625e639d28eccbf993f`. To su alternativni načini primene; ne primenjivati oba na isto stablo. Pripremljena lokalna kopija već sadrži dopunu.

Prethodni izveštaj i merenja opisuju prethodnu fazu; nova Organization definicija dodaje mali JSON-LD zapis. Ova dopuna ne menja zaključke o nedostajućim produkcionim DB/CDN merenjima.

## Primarni izvori

- [Next.js: JSON-LD u layout/page komponentama](https://nextjs.org/docs/15/app/guides/json-ld)
- [Google Search Central: Organization](https://developers.google.com/search/docs/appearance/structured-data/organization)
- [Zvanični logotip](https://www.gitarakordi.com/brand/gitarakordi-guitar.svg)
