import { GUITAR_GUIDE_ANSWERS_UPDATED_ON, type GuitarGuide } from "../guitarGuides"
import { articleData } from "./structured-data"

export function guideArticleData(guide: GuitarGuide, path: string, locale: "sr" | "en") {
  return {
    ...articleData(guide.title[locale], path, locale === "en" ? "en" : "sr-Latn", GUITAR_GUIDE_ANSWERS_UPDATED_ON),
    description: guide.answer[locale],
    ...(guide.source ? { citation: { "@type": "CreativeWork", name: guide.source.title, url: guide.source.href } } : {}),
  }
}
