import PageSchema from "@/app/components/PageSchema"
import Link from "next/link"
import { Mail } from "lucide-react"
import GuideText from "@/app/components/GuideText"
import { PARTNER_CONTACT_MAILTO } from "@/lib/site-contact"
import { publicPageMetadata } from "@/lib/seo/metadata"

export const metadata = publicPageMetadata(
  "Oglašavanje i saradnja",
  "Predloži saradnju sa GitarAkordijem. Poziv prodavnicama gitara, muzičkim školama, servisima instrumenata i muzičkim portalima.",
  "/oglasavanje",
)

const partners = [
  { sr: "Prodavnice gitara i muzičke opreme", en: "Guitar and music equipment shops" },
  { sr: "Muzičke škole i nastavnici gitare", en: "Music schools and guitar teachers" },
  { sr: "Servisi instrumenata i graditelji gitara", en: "Instrument repair shops and guitar makers" },
  { sr: "Muzički portali i drugi partneri koji se obraćaju gitaristima", en: "Music websites and other partners who serve guitar players" },
]

export default function AdvertisingPage() {
  return <article className="mx-auto max-w-3xl space-y-5 py-10 leading-relaxed">
    <PageSchema sr={{ title: "Oglašavanje i saradnja", path: "/oglasavanje" }}  />
    <h1 className="text-2xl font-bold"><GuideText text={{ sr: "Oglašavanje i saradnja", en: "Advertising and partnerships" }} /></h1>
    <p><GuideText text={{
      sr: "Na GitarAkordiju ljudi traže pesme, uče hvatove i vežbaju gitaru. Ako im tvoja ponuda može pomoći, pošalji nam predlog saradnje.",
      en: "People use GitarAkordi to find songs, learn chord shapes and practise guitar. If your offer could help them, send us a partnership proposal.",
    }} /></p>
    <section aria-labelledby="partner-types" className="space-y-2">
      <h2 id="partner-types" className="text-lg font-semibold"><GuideText text={{ sr: "Sa kim sarađujemo", en: "Who we work with" }} /></h2>
      <ul className="list-disc space-y-1 pl-5">{partners.map(partner => <li key={partner.sr}><GuideText text={partner} /></li>)}</ul>
    </section>
    <section aria-labelledby="partner-formats" className="space-y-2">
      <h2 id="partner-formats" className="text-lg font-semibold"><GuideText text={{ sr: "Mogućnosti saradnje", en: "Partnership options" }} /></h2>
      <p><GuideText text={{
        sr: "Možemo dogovoriti razmenu linkova, besplatnu promociju ili plaćenu kampanju. Na raspolaganju su tekstualna preporuka, logo partnera i slikovni baner. Format, poziciju i trajanje dogovaramo za svaku saradnju.",
        en: "We can arrange a link exchange, a free promotion or a paid campaign. Options include a text recommendation, a partner logo or an image banner. We agree on format, placement and duration for each campaign.",
      }} /></p>
    </section>
    <p><GuideText text={{
      sr: "U poruci navedi ko si, adresu svog sajta i šta želiš da predstaviš posetiocima.",
      en: "In your message, tell us who you are, share your website and describe what you would like to promote.",
    }} /></p>
    <div className="flex flex-wrap items-center gap-4">
      <a href={PARTNER_CONTACT_MAILTO} className="ui-button ui-button-primary"><Mail aria-hidden="true" /><GuideText text={{ sr: "Predloži saradnju", en: "Propose a partnership" }} /></a>
      <Link href="/kontakt" prefetch={false} className="underline underline-offset-2"><GuideText text={{ sr: "Kontakt", en: "Contact" }} /></Link>
    </div>
  </article>
}
