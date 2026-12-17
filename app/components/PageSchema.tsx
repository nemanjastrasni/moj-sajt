"use client"
import { useContext } from "react"
import { RouteLocaleContext } from "./LocaleProvider"
import StructuredData from "./StructuredData"
import { articleData, webPageData } from "@/lib/seo/structured-data"
// The same translated pages render on both URLs. RouteLocaleContext also has
// its URL-derived value during SSR, so the initial JSON-LD has the right language.
export default function PageSchema({ sr, en, article = false }: { sr: { title: string; path: string }; en?: { title: string; path: string }; article?: boolean }) {
  const english = useContext(RouteLocaleContext) === "en" && en
  const page = english || sr, language = english ? "en" : "sr-Latn"
  return <StructuredData data={article ? articleData(page.title, page.path, language) : webPageData(page.title, page.path, language)} />
}
