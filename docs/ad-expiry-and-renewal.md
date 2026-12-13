# Istek i obnavljanje reklama

U administraciji `/admin/ads` svaka kampanja prikazuje status, preostale dane i tačan kraj po vremenu Srbije. Rok je odvojen od statusa aktivacije: neaktivna kampanja takođe može imati istekao datum. Bez kraja se prikazuje „Bez zakazanog isteka“.

## Filteri

- Sve kampanje: sve koje nisu arhivirane.
- Ističu uskoro: kraj je posle trenutka učitavanja, danas ili tokom sledećih sedam kalendarskih datuma u Srbiji. Uključene su neaktivne i zakazane kampanje; najbliži kraj je prvi.
- Istekle: kraj je manji ili jednak trenutku učitavanja, bez obzira na aktivnu zastavicu; najnoviji istek je prvi.
- Bez isteka: kampanje kojima kraj nije zakazan.

Brojači obuhvataju ceo nearhivirani katalog, ne samo stranicu. Arhiva se pregleda odvojeno. Filteri resetuju paginaciju, a promena perioda statistike zadržava izabrani filter. „Nova reklama“ otvara prazan editor u pregledu svih kampanja.

Oznake „Ističe danas/sutra/za X dana“ koriste srpske kalendarske datume, uključujući promenu letnjeg/zimskog vremena. Istek samog prikaza i dalje se određuje tačnim trenutkom, kao u javnom katalogu. Pregled je snimak vremena učitavanja: dugme „Osveži pregled“ ponovo čita podatke. Nema slanja mejlova, push obaveštenja ili automatskog obnavljanja.

## Obnovi

Dugme postoji samo za nearhiviranu kampanju sa zakazanim krajem. Otvara pregled trenutnog i novog datuma uz izbor 30, 90 ili 365 dana, podrazumevano 90. Samo otvaranje i promena izbora ništa ne čuvaju.

- Budući kraj: dani se dodaju na postojeći kraj, pa se preostalo vreme ne gubi.
- Istekli kraj: novo trajanje počinje u trenutku potvrde na serveru. Pregled u dijalogu je označen kao približan; uspeh prikazuje stvarno sačuvan datum.
- Jedan dan obnove znači 24 sata. Prikaz datuma je po vremenu Srbije, pa lokalni sat može da se pomeri kada period prelazi promenu letnjeg/zimskog vremena.
- Obnova postavlja aktivnu zastavicu. Zakazani početak ostaje isti i nastavlja da ograničava javni prikaz. Prioritet i ograničenja pozicije takođe ostaju na snazi.
- Kampanja bez kraja ne dobija novi rok ovom radnjom; datum se po potrebi postavlja kroz Uredi. Arhivirane kampanje se ne obnavljaju.
- Aktiviranje isteklog oglasa bez novog kraja vraća jasnu grešku i upućuje na Obnovi/Uredi, umesto da deluje kao da je javni prikaz nastavljen.

Menjaju se samo `endsAt`, `active` i verzija reda. Isti ID, početak, link, tekst, saradnja, slike, interne napomene, pozicije, prioriteti i zbirna statistika ostaju. Obnova ne znači naplatu.

Potrebni su trenutno važeća admin prava, eksplicitna potvrda i postojeća verzija nearhiviranog reda. Prava se proveravaju i unutar transakcije; atomarni `updateMany` sa verzijom sprečava prepisivanje paralelne izmene ili ponovljeno produžavanje starim zahtevom. Za slike i pozicije važe postojeći uslovi aktiviranja. Stari zahtev mora da osveži podatke pre ponovnog pokušaja.

Dijalog je smešten izvan redova tabele. Zato potvrda sa novim datumom ostaje vidljiva i kada obnovljeni red odmah nestane iz filtera „Istekle“ ili „Ističu uskoro“. Posle zatvaranja ostaje poruka o uspehu i osvežava se pregled. Neuspeh invalidacije keša posle uspešnog upisa ne predstavlja se kao neuspeo upis; postojeći ograničeni TTL javnog kataloga ostaje rezervni mehanizam.

## Provera i objava

```sh
npm run test:ads
node scripts/check-ad-renewal-db.cjs --ca PUTANJA_DO_CA
```

Test baze kreira isključivo privremene tabele, izvršava funkciju obnavljanja preko transakcionog adaptera i na kraju radi ROLLBACK. Proverava budući i istekli rok, promenu verzije, odbijanje zastarelog zahteva, zabranu pristupa, arhivu, neograničeno trajanje, očuvanje drugih polja/pozicija/statistike i uspešan odgovor uprkos grešci keša. Ne obnavlja stvarne kampanje.

Pregledač je proveren sa stvarnim komponentama i izolovanim lokalnim kampanjama: filteri i brojači, očuvanje perioda statistike, obnovljen red koji nestaje iz filtera, trajna potvrda novog datuma, ponovno aktiviranje isteklog oglasa, odsustvo dugmeta za oglas bez roka i dijalog u prozoru 390 × 480 px. Nisu menjani produkcioni oglasi niti njihov sačuvani rok. Za objavu nisu potrebne migracija baze ili nove promenljive okruženja.
