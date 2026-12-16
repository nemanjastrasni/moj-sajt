import { readEngagement } from "@/lib/engagement/server"
import { readSearchAnalytics } from "@/lib/searchAnalytics/server"
import EngagementSummary from "./summary"
import styles from "./summary.module.css"

export const dynamic = "force-dynamic"
export default async function Page() {
  const result = await readEngagement()
  const search = await readSearchAnalytics()
  return <section className="admin-page">
    <h1>Analiza korišćenja</h1>
    {result.available ? <EngagementSummary report={result.report} /> : <p role="alert">Analitika korišćenja naloga trenutno nije dostupna.</p>}
    <section className={styles.summary} aria-labelledby="search-analytics-title">
      <h2 id="search-analytics-title">Pretraga pesama</h2>
      <p>Računaju se potvrde tasterom Enter, otvaranje rezultata ili klik na „Predloži ovu pesmu“. Upiti pokrenuti tokom kucanja i greške pretrage ne ulaze u zbir.</p>
      {search.status === "ready" ? <>
        <div className={styles.table}><table>
          <thead><tr><th scope="col">Period (UTC)</th><th scope="col">Potvrđene pretrage</th><th scope="col">Bez rezultata</th><th scope="col">Udeo bez rezultata</th></tr></thead>
          <tbody>{([["7 dana", search.report.seven], ["30 dana", search.report.thirty]] as const).map(([label, counts]) =>
            <tr key={label}><th scope="row">{label}</th><td>{counts.confirmed.toLocaleString("sr-Latn")}</td><td>{counts.withoutResults.toLocaleString("sr-Latn")}</td><td>
              {counts.confirmed ? new Intl.NumberFormat("sr-Latn", { style: "percent", maximumFractionDigits: 1 }).format(counts.withoutResults / counts.confirmed) : "—"}
            </td></tr>)}</tbody>
        </table></div>
        <p className="admin-muted">{search.report.firstDay
          ? "Prvi zabeleženi dan u prikazanom periodu: " + search.report.firstDay + ". Pregled se kešira do 60 sekundi."
          : "Još nema zabeleženih potvrda."}</p>
      </> : search.status === "disabled"
        ? <p>Merenje pretrage je isključeno.</p>
        : <p role="alert">Statistika pretrage trenutno nije dostupna. Proveri da li je primenjen SQL za merenje pretrage.</p>}
    </section>
  </section>
}
