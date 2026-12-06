# Plutajući muzički plejer

Posle pokretanja muzičke liste, kvadratić „Plutajuci plejer” otvara vidljiv
Document Picture-in-Picture prozor. Dostupnost se proverava u pregledaču;
Chrome i Edge na računaru podržavaju ovaj način prikaza. Otvaranje zahteva klik
korisnika i ne uključuje se automatski pri sledećoj poseti.

Glavna kartica mora ostati otvorena. Isključivanje kvadratića ili zatvaranje
plutajućeg prozora vraća plejer na stranicu. Zatvaranje muzike zaustavlja oba
prikaza. Čuvaju se trenutna stavka, proteklo vreme, indeks YouTube plejliste i
pauzirano stanje; promena prikaza ponovo učitava YouTube plejer i može kratko
prekinuti zvuk. YouTube i pregledač i dalje mogu blokirati automatsko pokretanje.

Reprodukciju prati vidljivost dokumenta u kojem se stvarno nalazi video.
Sakrivanje glavne kartice ne pauzira vidljiv plutajući plejer. Uobičajena
pravila pauziranja ostaju aktivna u prikazu na stranici.

Plutajući prozor sadrži okvir sa istog domena (`/music-player-frame`). Time
YouTube dobija stvarni HTTP Referer umesto `about:blank`, koji izaziva grešku
153. Ovaj dokument ne sadrži korisničke podatke, nije indeksiran i može biti
ugrađen samo sa istog domena. YouTube SDK se učitava zasebno u svakom dokumentu
da bi poruke i kontrole išle odgovarajućem plejeru. Nema izdvajanja zvuka ili
skrivenog pozadinskog plejera.

Provere: `node --test scripts/test-music-player-windows.cjs scripts/test-music.cjs scripts/test-music-share.cjs scripts/test-i18n.cjs`.
Ručno proveriti otvaranje, promenu prozora, sledeću pesmu, povratak pri
isključenom kvadratiću, zatvaranje preko X, zaustavljanje i nepodržan pregledač.
