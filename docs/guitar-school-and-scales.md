# Škola gitare i interaktivne skale

Prva verzija, 13. decembar 2026. Osnova: `5aca064`. Navigacija sada vodi na `/skola-gitare`, sa karticama za postojeće akorde, nove skale i postojeće vodiče/vežbe. Stare adrese `/akordi` i pojedinačnih hvatova ostaju. Stranica škole povezuje štimer i postojeći metronom. Dugme Nazad sa korena akorda, skala, vodiča i štimera vodi u školu; roditelji pojedinačnih hvatova ostaju nepromenjeni.

## Skale

`/skale` posle dopune od 14. decembra sadrži 23 vrste u svih 12 osnovnih tonova, ukupno 276 konfiguracija:

- Osnovne: molska pentatonika, durska, prirodna molska i durska pentatonika.
- Bluz: molska i durska bluz skala, izdvojene u posebnu grupu.
- Džez i simetrične: dorska, miksolidijska, džez melodijska molska, celostepena, umanjena polustepen–stepen, umanjena stepen–polustepen, dominantna bebop, lidijska dominantna i alterovana dominantna.
- Dodatne: harmonijska molska, frigijska, lidijska, lokrijska, frigijska dominantna, dvostruka harmonijska durska, mađarska molska i kromatska sa svih 12 tonova.

Dopuna zatvara šest nedostajućih vrsta iz početnog spiska i dodaje dve džez skale. Sve koriste postojeći izbor tona, vrat do 24. praga, zvuk i metronom. Za osam novih skala nema izmišljenog prstoreda: i dalje se prikazuje pozicioni prozor, dok je numerisani predlog dostupan za pet osnovnih skala. Alterovana je zapisana prema dominantnoj funkciji (1–♭2–♯2–3–♭5–♭6–♭7); to su iste visine kao sedmi modus melodijskog mola, sa enharmonski preimenovanim stepenima. Dvostruka harmonijska durska i frigijska dominantna ostaju odvojene zbog različite septime.

Intervali, tonovi, SVG-free HTML mreža i položaji računaju se iz muzičkih pravila. To nisu preuzeti dijagrami ili kopirani tekstovi lekcija. Kromatska skala menja početak, ali u svakom izboru zadržava svih 12 visina; nije predstavljena kao dvanaesttonska kompoziciona tehnika. Džez melodijski mol koristi isti oblik u oba smera, uz jasno objašnjenje razlike od klasičnog silaznog oblika.

Dugmad osnovnog tona menjaju izabranu skalu. Dugme tona na vratu pušta tu stvarnu visinu, uključujući oktavu i standardno štimovanje E2–A2–D3–G3–B3–E4. Nazivi prate stepene skale: C-molska pentatonika daje C–E♭–F–G–B♭, a C♯-molska C♯–E–F♯–G♯–B. Enharmonski izbori koriste praktične osnovne nazive za durske i molske skale; B označava regionalno H. Ne menjaju se postojeće oznake u pesmama.

Može se prikazati ceo vrat do 12. ili 24. praga, ili jedan pozicioni prozor. Tanka žica je gore. Na malom ekranu sam vrat se horizontalno pomera, bez prelivanja cele stranice. Osnovni ton ima zelenu boju, poseban okvir i oznaku stepena 1; ton koji trenutno svira ima dodatni okvir.

Molska pentatonika ima pet eksplicitnih prenosivih obrazaca, sa predlogom prstoreda 1–4. Treći obrazac sadrži pomeranje ruke na G i B žici. Ostale četiri ranije podržane skale imaju po jedan obrazac: durska, prirodna molska, durska pentatonika i molska bluz. Za prirodni mol objašnjeno je pomeranje ruke na trećoj žici. Za druge skale, uključujući novu dursku bluz, prikazuju se tonovi u prozoru bez izmišljenih brojeva prstiju. Ovo nije automatska ergonomska procena ruke.

### Povezivanje pentatonskih pozicija

Izbor „Poveži pozicije” prikazuje susedne parove 1→2, 2→3, 3→4, 4→5 i 5→1 u sledećoj oktavi. Zajednička mesta imaju svetli dvostruki okvir; tonovi druge pozicije su ljubičasti, dok osnovni ton ostaje zelen. Sviranje vodi uzlazno kroz prvu izabranu poziciju i silazno kroz drugu, preko svih šest žica. Kursor prati žicu i prag, a ne samo MIDI visinu. Na zajedničkom mestu tokom sviranja prikazuje se prst aktivne pozicije; u mirovanju se koristi prst druge pozicije. Pomoć i originalna vežba objašnjavaju taj izbor i prelaz na tankoj E žici.

Svih 60 pozicija i svih 60 susednih parova ostaju unutar pragova 1–24. Zatvorena prva pozicija u E je na 12. pragu, u F na prvom. Ako je za vezu 5→1 potrebno, ceo par se pomera za oktavu kako bi ostao u tom opsegu; ne prelazi se unazad na nižu prvu poziciju.

## Zvuk i tempo

Klik na ton svira pojedinačni ton. U prikazu celog vrata automatska vežba svira jednu oktavu; u prikazu pozicije svira tačno prikazane tonove preko šest žica, uzlazno, silazno ili u oba smera, na 40–240 BPM. Veza pozicija ima fiksni smer: prvom gore, drugom dole. Audio niz je ograničen na 64 koraka, dovoljno i za prikaz kromatske pozicije u oba smera. Ponavljanje, glasnoća i metronomski klik u 4/4 podešavaju se pre sviranja. Klik i tonovi koriste isti Web Audio sat. Na granici ponavljanja uzlazno/silaznog ciklusa početni ton se ne duplira.

Web Audio modul učitava se tek na korisnikov klik. Nema automatskog zvuka, preuzimanja semplova ili zahteva za mikrofon. Resume se poziva tokom korisničkog gesta pre čekanja dinamičkog importa; početak ima rok od 10 sekundi i može se otkazati. Promena tona/skale/prikaza, Stop, odlazak sa stranice, skrivanje taba ili preuzimanje zajedničkog audio alata zaustavljaju zvuk, zatvaraju kontekst i uklanjaju tajmere. Posle zastoja glavne niti propušteni udarci se preskaču umesto naglog puštanja zaostatka.

Raspored ima prevedene srpske i engleske stranice `/en/guitar-school` i `/en/guitar-scales`, povezane canonical/hreflang podatke i sitemap unose. Ne generišu se posebne tanke stranice za svaku od 276 postavki. Škola je označena kao aktivna i pri pregledu postojećih akorda ili engleske stranice skala.

## Granice prve verzije

Nema promene baze, migracija, novih zavisnosti ili spoljnog API-ja za skale. Nema sačuvanog napretka, garantovanog offline keširanja skala, novih pratnji, automatskog preporučivanja skala uz pesme ili kompletnog nastavnog programa. Vežbe i objašnjenja u novim stranicama originalno su napisani za ovu implementaciju; postojeći vodiči ostaju dostupni. Sajt i dalje ima svoje ranije globalne servise, poput prisustva korisnika.

## Provere

- Nezavisni očekivani tonovi svih 23 skale u C i enharmonskih primera C♯/D♭; dodatna provera novih modusa prema roditeljskim skalama.
- Svih 276 konfiguracija: stvarni MIDI tonovi žica/pragova, tonovi skale, oktave, dostižnost cele oktave u osnovnom obrascu i dozvoljeni brojevi prstiju.
- Pet nezavisnih referentnih rasporeda u A molu; svih 60 pozicija i parova, zajedničke koordinate, opseg, prstored, smer, kraj/petlja i audio indeks kroz prelaz između pozicija.
- Dopuna sa pozicijama je proverena u lokalnom browseru sa stvarnim komponentama: reprodukcija pete pozicije, veza 5→1 u A i E, durski bluz, duži kromatski niz, zaustavljanje promenom skale i pokretanjem metronoma. Na 320 i 390 px stranica se ne preliva. Ovo nije provera Safarija ili stvarnog telefona.
- Audio sat na 40, 80 i 240 BPM, referenca A4 = 440 Hz, završetak, otkazivanje, petlja, tišina na 0%, odbijanje neispravnog ulaza i oporavak od dugog zastoja bez nagomilanih tonova.
- Regresije navigacije, mobilnog menija, prevoda, sitemap/canonical veza, postojećeg metronoma i štimera.
- TypeScript, ciljani ESLint i Next.js produkciona kompilacija u režimu `--experimental-build-mode compile`. To nije potpuni produkcioni prerender sa stvarnom bazom.
- U lokalnom browseru sa stvarnim komponentama provereni su promena C/C♯/A, kromatska, prstored, reprodukcija i prekid zvuka pri promeni tona i otvaranju metronoma, tamna/svetla tema, engleska verzija i ulazak kroz novi meni. Na 320, 390 i 1366 px nije nađeno prelivanje cele stranice. Safari i stvarni Apple uređaj nisu bili dostupni.
- Manifest prve produkcione kompilacije potvrdio je da audio modul nije početni zahtev ni početne ni stranice skala. Tadašnja dva JS fajla stranice skala koja nisu u početnom skupu početne imala su približno 9,7 KB gzip; to nije aktuelno merenje posle dopuna ni veličina celog sajta.

Pokretanje novih testova: `npm run test:scales`. Commit, push i objavu obavlja vlasnik. Lokalne browser probe koriste izdvojeni preview i ne upisuju produkcione podatke.

## Teorijske reference

- [Jamey Aebersold — Scale Syllabus](https://www.jazzbooks.com/mm5/download/FREE-scale-syllabus.pdf): proverene intervalne formule i razlika simetričnih/džez skala; bez preuzimanja grafika ili vežbi.
- [Fender — A minor pentatonic](https://www.fender.com/articles/scales/a-minor-pentatonic-guitar-scale): kontrola uobičajenog pomerljivog pentatonskog obrasca.
- [Musopen — scales and modes](https://musopen.org/education/instrument/guitar/scales-modes/): pregled intervalnog građenja skala i pozicionog vežbanja.
- [TalkingBass — Scale Reference Manual](https://members.talkingbass.net/wp-content/uploads/2021/10/scale-reference-manual-for-bass.pdf): kontrola intervalnih formula modusa, mađarskog mola i dvostruke harmonijske skale; ne preuzimaju se dijagrami ili prstored.
- [University of Puget Sound — Jazz Scales](https://musictheory.pugetsound.edu/mt21c/JazzScales.html): kontrola lidijske dominantne i alterovane kao modusa melodijskog mola.
- [Berklee PULSE — A Major Blues](https://pulse.berklee.edu/scales/a-major-blues-scale.html): nezavisna kontrola tonova durske bluz skale.
- [Canton Music Academy — five minor pentatonic positions](https://www.cantonmusicacademy.com/minor-pentatonic-scales/): kontrola koncepta pet susednih oblika i ponavljanja u oktavi. Grafika, vežba i predlozi prstoreda ovde su originalni.
