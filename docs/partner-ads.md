# Reklame i partneri

Na stranici `/admin/ads` administrator može da pripremi kampanju, izabere pozicije, pogleda izgled i uključi prikaz. Nova kampanja je podrazumevano neaktivna. Dugme **Obriši** arhivira kampanju i zadržava njenu statistiku. Datumi početka i završetka unose se u vremenu Srbije. Statistika se sabira po UTC danima.

## Podešavanje okruženja

1. Proveriti `prisma/sql/partner-ads.sql` na odvojenoj bazi. Posle odobrenja izvršiti SQL nad predviđenom bazom. Prisma klijent se generiše tokom postojećeg produkcionog builda.
2. Za logo i banere pripremiti Supabase Storage bucket `partner-ads` sa javnim čitanjem slika. Ograničiti prihvaćene objekte na `image/webp` i veličinu do 100 KiB. Otpremanje obavlja server preko admin rute. Privatne podatke ne postavljati u bucket.
3. U Renderu podesiti `PARTNER_ADS_STORAGE_URL` na osnovnu adresu Supabase projekta, oblika `https://<project-ref>.supabase.co`. `PARTNER_ADS_STORAGE_SERVICE_ROLE_KEY` je serverski Supabase service role JWT za Storage. Vrednost uneti direktno u Render. Tekstualne kampanje rade bez Storage podešavanja.
4. Statistički događaji i potvrde otpremanja potpisuju se pomoću `PARTNER_ADS_TOKEN_SECRET` ili postojećeg `NEXTAUTH_SECRET`. Poseban ključ je opcionalan i ostaje na serveru.
5. Javni prikaz se uključuje postavljanjem `PARTNER_ADS_ENABLED=1` uz build i deploy. Sa isključenim prikazom admin može da pripremi kampanje i slike, a stranice ne pozivaju katalog reklama. Vrednost promenljive treba da bude ista pri buildu i pokretanju aplikacije.

U kampanju upisati odredište koje vodi na ponudu partnera. Uobičajeni klik otvara spoljni sajt u novoj kartici. Supabase čuva optimizovane kopije pod nazivima izvedenim iz sadržaja. Promena slike dobija novu adresu. Slike koje više ne pripadaju nijednoj kampanji uklanjaju se iz skladišta ručno nakon provere da ih druga kampanja ne koristi.

## Prikaz i merenje

- Jedan upit puni javni katalog i pozicije. Katalog u Next Data Cache-u ima period osvežavanja od 60 sekundi. Čuvanje, aktiviranje, deaktiviranje i arhiviranje invalidiraju tag `partner-ads`. Stranice koje su već otvorene mogu prikazivati ranije primljen sadržaj do narednog učitavanja. Zakazani istek se proverava i u otvorenom pregledaču.
- Promotivna slika se preuzima sa Storage CDN-a. Po otpremanju nastaju dve WebP dimenzije. Slike u desktop bočnom baneru ne učitavaju se na užim ekranima.
- Prikaz se beleži ako je bar 50% kartice vidljivo najmanje jednu sekundu. Prikazi i klikovi nemaju identifikator korisnika, a pregledač šalje događaje bez sesijskih kolačića. Svaki otvoreni prikaz kartice može da izbroji jedan prikaz, pa broj prikaza predstavlja prikaze kartica, a ne broj različitih posetilaca.
- Render drži ograničen međuspremnik u memoriji. Uobičajen interval upisa je do jednog minuta, a veći paket se šalje ranije. Posle neuspeha isti paket može biti bezbedno ponovljen. Restart, nedostupnost mreže i ograničenja pregledača mogu izostaviti deo događaja. Statistika je procena pogodna za izveštaj o kampanji.
- Zakazivanje u aplikaciji se proverava pri prikazu. Posle promene postavki ili vremena početka proveriti naslovnu stranicu i JSON na `/api/partner-ads` na testnom okruženju, a zatim mobilni prikaz i režim sviranja.

## Provera pre objave

```powershell
node --test scripts/test-partner-ads.cjs
npm run build
```

U testnom okruženju proveriti čuvanje kampanje sa dve pozicije, upload banera, redosled na istoj poziciji, brisanje u arhivu, statistiku i blokadu admin radnji za običnog korisnika. Pre javne objave proveriti potrošnju Supabase Storage-a i zaglavlja isporučenih slika. Za hitno isključenje pojedine kampanje koristiti **Deaktiviraj**. Isključenje svih reklama može se uraditi promenom `PARTNER_ADS_ENABLED` i ponovnim buildom.
