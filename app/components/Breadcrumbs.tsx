import Link from "next/link"
import StructuredData from "./StructuredData"
import { breadcrumbData, webPageData, type BreadcrumbItem } from "@/lib/seo/structured-data"
import styles from "./Breadcrumbs.module.css"

export default function Breadcrumbs({ items, label = "Putanja stranice", canonicalPath }: { items: BreadcrumbItem[]; label?: string; canonicalPath?: string }) {
  const current = items.at(-1)
  return <>
    <nav className={styles.nav} aria-label={label}>
      <ol>{items.map((item, index) => <li key={item.path}>
        {index > 0 && <span className={styles.separator} aria-hidden="true">›</span>}
        {index === items.length - 1 ? <span aria-current="page">{item.name}</span> : <Link href={item.path} prefetch={false}>{item.name}</Link>}
      </li>)}</ol>
    </nav>
    <StructuredData data={{ ...breadcrumbData(items), subjectOf: current ? webPageData(current.name, canonicalPath ?? current.path, current.path.startsWith("/en") ? "en" : "sr-Latn") : undefined }} />
  </>
}
