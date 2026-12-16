import type { GuideText } from "./guitarGuides"

const text = (sr: string, en: string): GuideText => ({ sr, en })
export const guitarAlternative = {
  title: text("Alternativa za Ultimate Guitar: akordi za srpske pesme", "Ultimate Guitar alternative for Serbian guitar chords"),
  description: text(
    "Tražiš akorde za srpske i ex-Yu pesme? Pregledaj repertoar GitarAkordija, transpoziciju, dijagrame akorda, offline plejliste i PDF pesmarice.",
    "Looking for Serbian and ex-Yugoslav guitar chords? Explore GitarAkordi's repertoire, transposition, chord diagrams, offline playlists and PDF songbooks.",
  ),
  answer: text(
    "GitarAkordi je alternativa za gitariste koji traže akorde za srpske i druge regionalne pesme. Pronađi naslov ili izvođača, proveri konkretan zapis i uvežbaj ga uz transpoziciju, dijagrame i automatsko skrolovanje.",
    "GitarAkordi is an alternative for guitarists looking for chords to Serbian and other regional songs. Find a song or artist, check the chart and practise with transposition, chord diagrams and auto-scroll.",
  ),
  catalog: [
    { href: "/pesme/domace", name: text("Domaće i ex-Yu zabavne pesme", "Serbian and ex-Yugoslav pop and rock songs") },
    { href: "/pesme/narodne", name: text("Narodne pesme", "Folk songs") },
    { href: "/pesme/strane", name: text("Strane pesme", "International songs") },
  ],
  features: [
    {
      name: text("Transpozicija", "Transposition"),
      description: text("Na zapisima sa akordima promeni tonalitet dugmadima + i −. Capo alat preračunava hvatove kada to izvorni zapis dozvoljava.", "Use + and − to transpose charts with chords. The capo tool recalculates chord shapes when the original chart supports it."),
      href: "/vodici/capo-i-promena-tonaliteta", link: text("Vodič za capo i tonalitet", "Capo and transposition guide"),
    },
    {
      name: text("Automatsko skrolovanje", "Auto-scroll"),
      description: text("Pokreni ili pauziraj skrolovanje na stranici pesme i podesi brzinu prema tempu vežbanja.", "Start or pause scrolling on a song page and set the speed to match your practice tempo."),
    },
    {
      name: text("Dijagrami akorda", "Chord diagrams"),
      description: text("Pogledaj hvatove po osnovnom tonu ili otvori dostupne dijagrame za akorde iz zapisa pesme.", "Browse chord shapes by root note or open the available diagrams for chords in a song chart."),
      href: "/akordi", link: text("Katalog dijagrama", "Chord diagram catalog"),
    },
    {
      name: text("Pesme bez interneta", "Offline access"),
      description: text("Sačuvaj svoju plejlistu dok imaš internet i otvori njenu kopiju u istom pregledaču na istom uređaju.", "Save your own playlist while online and open its copy in the same browser on the same device."),
      href: "/aplikacija", link: text("Uputstvo za offline korišćenje", "Offline setup instructions"),
    },
    {
      name: text("Plejliste za sviranje", "Guitar playlists"),
      description: text("Posetioci mogu da otvore javne izbore po kategoriji, težini ili akordima. Prijavi se da sačuvaš ličnu plejlistu i poređaš pesme za probu.", "Browse public song selections by category, difficulty or chord criteria. Sign in to save a personal playlist and arrange songs for rehearsal."),
      href: "/plejliste", link: text("Pregled plejlista", "Browse playlists"),
    },
    {
      name: text("PDF pesmarice", "PDF songbooks"),
      description: text("Preuzmi PDF pojedinačne pesme ili izvezi plejlistu za sviranje kao pesmaricu. Izvoz liste prati redosled pesama i sačuvana podešavanja.", "Download an individual chart as a PDF or export a performance playlist as a songbook. Playlist export follows the song order and saved settings."),
      href: "/vodici/plejliste-za-gitaru-i-pdf-pesmarica", link: text("Vodič za PDF pesmaricu", "PDF songbook guide"),
    },
    {
      name: text("Biografije i diskografije", "Artist biographies and discographies"),
      description: text("Otvori profil izvođača za biografiju i pregled izdanja gde su dostupni. Uz sadržaj su navedeni izvori i atribucije kada postoje.", "Open an artist profile for the available biography and discography. Where applicable, the page lists sources and credits."),
      href: "/biografija", link: text("Pregled profila izvođača", "Browse artist profiles"),
    },
  ],
  practiceAnswers: [
    {
      id: "alternative-transpose",
      question: text("Kako da prilagodim akorde svom glasu?", "How do I transpose chords to suit my voice?"),
      answer: text(
        "Ako ti je refren previsok, spusti tonalitet dugmetom − i probaj da ga otpevaš. Svaki pritisak pomera akorde za jedan polustepen. Na zapisu bez capoa, promena za −2 spušta akord G na F. Ako sviraš uz snimak, vrati transpoziciju na 0 pa proveri tonalitet snimka.",
        "If the chorus is too high, lower the key with the − button and try singing it again. Each press moves the chords by one semitone. On a chart without a capo, a change of −2 takes a G chord down to F. If you play along with a recording, reset transposition to 0, then check the recording’s key.",
      ),
    },
    {
      id: "alternative-offline",
      question: text("Kako da pripremim pesme za svirku bez interneta?", "How do I prepare songs for a gig without internet?"),
      answer: text(
        "Dok si povezan na internet, prijavi se, poređaj pesme u ličnoj plejlisti i izaberi „Sačuvaj listu za offline“. Sačekaj potvrdu, pa na istom uređaju otvori „Otvori offline pesme“ i proveri listu bez veze. Ako kasnije promeniš redosled ili podešavanja, osveži kopiju dok imaš internet.",
        "While online, sign in, arrange the songs in a personal playlist and choose “Sačuvaj listu za offline” (Save playlist offline). Wait for confirmation, then use “Otvori offline pesme” (Open offline songs) on the same device and test the list without a connection. If you later change the order or settings, refresh the copy while online.",
      ),
    },
  ],
} as const
