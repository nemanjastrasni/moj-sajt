import { adPositions, type AdPosition } from "@/lib/partnerAds/model"
import styles from "./AdminAds.module.css"

export default function AdPlacementGuide({ selected }: { selected: ReadonlySet<AdPosition> }) {
  function slot(position: AdPosition) {
    const place = adPositions[position]
    return <a href={`#ad-position-${position}`} className={styles.mapSlot} data-selected={selected.has(position)}>
      <strong>{place.label}</strong>
      <span>Najviše {place.limit} {place.limit === 1 ? "oglas" : "oglasa"}{selected.has(position) ? " · Izabrano" : ""}</span>
    </a>
  }
  return <details className={styles.placementGuide}>
    <summary>Gde se prikazuje reklama? Pogledaj mapu prostora</summary>
    <p className="admin-muted">Šematski prikaz položaja, ne veličine banera. Klik na naziv vodi do njegovog polja u formi; izbor pozicija se time ne menja.</p>
    <div className={styles.mapPages}>
      <section className={styles.mapPage} aria-label="Mapa reklama na početnoj">
        <h3>Početna stranica</h3>
        <div className={styles.mapPlaceholder}>Zaglavlje i meni</div>
        <div className={styles.mapHome}>
          <div className={styles.mapContent}>
            <div className={styles.mapPlaceholder}>Uvod i dugmad za pretragu</div>
            {slot("HOME_TOP")}
            <div className={styles.mapPlaceholder}>Naslovna slika i kategorije pesama</div>
            {slot("HOME_PARTNERS")}
            <div className={styles.mapPlaceholder}>Popularne i najnovije pesme, ostali sadržaj</div>
          </div>
          <div className={styles.mapSide}>{slot("DESKTOP_SIDE")}<small>Samo široki ekrani, od 1536 px</small></div>
        </div>
      </section>
      <div className={styles.mapContent}>
        <section className={styles.mapPage} aria-label="Mapa reklame uz pesmu">
          <h3>Stranica pesme</h3>
          <div className={styles.mapPlaceholder}>Naslov, kontrole, akordi i tekst pesme</div>
          {slot("SONG_BOTTOM")}
        </section>
        <section className={styles.mapPage} aria-label="Mapa reklame u katalogu akorda">
          <h3>Katalog akorda</h3>
          <div className={styles.mapPlaceholder}>Dijagrami, tabela i objašnjenja</div>
          {slot("CHORD_CATALOG")}
        </section>
        <section className={styles.mapPage} aria-label="Mapa reklame u štimeru">
          <h3>Online štimer: stranica i prozor</h3>
          <div className={styles.mapPlaceholder}>Štimer i njegov sadržaj</div>
          {slot("TUNER")}
        </section>
      </div>
    </div>
    <section className={styles.mapPage} aria-label="Mapa reklama u podnožju">
      <h3>Podnožje javnih stranica</h3>
      <div className={styles.mapPlaceholder}>Donji linkovi sajta</div>
      {slot("FOOTER")}
    </section>
  </details>
}
