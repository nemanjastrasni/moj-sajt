import type { AdPosition } from "./model"

export const adPlacementHelp: Record<AdPosition, string> = {
  HOME_TOP: "Na početnoj, posle uvoda i dugmadi za pretragu, a pre velike naslovne slike. Nije u zaglavlju sajta.",
  HOME_PARTNERS: "Na početnoj, ispod kategorija Narodne, Zabavne i Strane, a pre popularnih pesama.",
  SONG_BOTTOM: "Ispod prikaza pojedinačne pesme. Ne prikazuje se pri sviranju iz plejliste ili omiljenih pesama, niti u režimu sviranja.",
  CHORD_CATALOG: "Na dnu glavne stranice Akordi, posle dijagrama, tabele i objašnjenja. Ne na svakoj stranici pojedinačnog akorda.",
  TUNER: "Na stranici Online štimer pri dnu sadržaja, kao i u prozoru štimera ispod standardnog štima. U prozoru je nekad potrebno skrolovati.",
  DESKTOP_SIDE: "Desno od glavnog sadržaja početne stranice. Vidi se samo kada je prozor širok najmanje 1536 px; nema prikaza na telefonu.",
  FOOTER: "U podnožju javnih stranica, uz donje linkove sajta. Nije u administraciji, profilu ili prikazu za sviranje.",
}
