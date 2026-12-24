const descriptions: Record<string, string> = {
  "/pesme": "Pregledaj narodne, domaće i strane pesme za gitaru. Pronađi izvođača, otvori dostupne akorde i tekstove i sačuvaj izbor u svojoj plejlisti.",
  "/biografija": "Pročitaj biografije domaćih, narodnih i stranih izvođača. Pregledaj dostupne diskografije, proveri izvore i pronađi pesme sa akordima za gitaru.",
  "/plejliste": "Pronađi pesme za gitaru prema težini, broju akorda i kategoriji. Sastavi repertoar za vežbanje, uredi svoje plejliste i napravi PDF pesmaricu.",
  "/kontakt": "Pronađi kontakt za pitanja o pesmama, predloge i saradnju sa sajtom GitarAkordi, uz veze ka informacijama o sajtu i izvorima sadržaja.",
  "/skale": "Istraži skale na interaktivnom vratu gitare: izaberi tonalitet, pogledaj tonove i poslušaj skalu. Vežbaj pentatoniku i kratke fraze uz metronom.",
  "/en/guitar-scales": "Explore guitar scales on an interactive fretboard. Choose a key and scale, hear the notes and practise short phrases with a metronome.",
  "/vodici/vezbanje-promene-akorda": "Vežbaj prelaz između Em i Am uz male pokrete prstiju i ravnomeran puls. Proveri svaku žicu, zatim postepeno poveži promene sa sviranjem pesme.",
  "/en/guides/practising-chord-changes": "Practise switching between Em and Am with small finger movements and a steady pulse. Check each string, then apply the chord changes to a song.",
  "/vodici/capo-i-promena-tonaliteta": "Razumi razliku između hvata i zvučnog akorda kada koristiš capo. Pogledaj kako transponovanje menja zapis i kako da prilagodiš pesmu svom glasu.",
  "/en/guides/capo-and-transposition": "Understand the difference between a chord shape and its sound when using a capo. Learn how transposition changes a chart and adapt songs to your voice.",
  "/vodici/plejliste-za-gitaru-i-pdf-pesmarica": "Napravi ličnu plejlistu za gitaru, dodaj pesme, uredi redosled i prilagodi tonalitet. Pripremi repertoar za sviranje i izvezi PDF pesmaricu.",
  "/vodici/youtube-muzika-i-muzicke-plejliste": "Napravi muzičku listu za slušanje YouTube snimaka na sajtu GitarAkordi. Dodaj pesme, uredi listu i izaberi kada želiš da je podeliš sa drugima.",
  "/en/guides/youtube-music-and-listening-playlists": "Create a listening playlist with YouTube recordings on GitarAkordi. Add songs, arrange your list and choose when you want to share it with others.",
  "/prijava-povrede": "Saznaj kako da prijaviš sadržaj koji povređuje autorska prava ili privatnost na sajtu GitarAkordi i koje podatke treba da dostaviš uz prijavu.",
  "/foto-izvori": "Pregledaj autore, izvore i licence fotografija izvođača na sajtu GitarAkordi, uz veze ka izvornim fotografijama i napomene o izmenama.",
  "/wiki-izvori": "Proveri izvore biografija i diskografija izvođača: Wikipedia revizije, istoriju autora, licence CC BY-SA i napomene o izmenama teksta.",
  "/biografija/domace": "Pronađi domaće i ex-Yu pop i rok izvođače po početnom slovu. Pročitaj dostupne biografije, pregledaj diskografije i otvori njihove pesme.",
  "/en/guitar-tuner": "Tune your guitar with your phone or computer microphone. Check the notes and frequencies for all six strings and learn how to adjust your tuning.",
  "/vodici/kako-se-citaju-akordi-za-gitaru": "Nauči da čitaš dijagrame akorda za gitaru: žice, pragove, oznake X i 0 i raspored prstiju. Proveri objašnjenja na primerima Em i Am.",
  "/en/guides/reading-guitar-chord-diagrams": "Learn to read guitar chord diagrams: strings, frets, X and 0 markings and finger positions. Follow the Em and Am examples and check each string.",
  "/skola-gitare": "Počni da učiš gitaru uz dijagrame akorda, skale sa zvukom i kratke vežbe. Prati lekcije, naštimuj gitaru i vežbaj promene uz metronom.",
}
export function descriptionForPage(description: string, path: string) {
  const cleaned = description.replace(/\s+/g, " ").trim()
  const text = descriptions[path] ?? cleaned
  if (text.length <= 160) return text
  const opening = text.slice(0, 159).replace(/[\uD800-\uDBFF]$/u, "")
  const lastSentence = [...opening.matchAll(/[.!?](?=\s)/gu)].at(-1)?.index
  if (lastSentence !== undefined && lastSentence >= 100) return opening.slice(0, lastSentence + 1)
  const boundary = opening.lastIndexOf(" ")
  const words = (boundary > 0 ? opening.slice(0, boundary) : opening).trimEnd().replace(/[,:;–—-]$/u, "").trimEnd()
  return words + "…"
}
