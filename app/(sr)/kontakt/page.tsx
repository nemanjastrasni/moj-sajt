import PageSchema from "@/app/components/PageSchema"
import { publicPageMetadata } from "@/lib/seo/metadata"
import Link from "next/link"
import { ArrowRight, Mail } from "lucide-react"
import UiText from "@/app/components/UiText"
import GuideText from "@/app/components/GuideText"
import { CONTACT_MAILTO, PUBLIC_CONTACT_EMAIL, PUBLIC_OPERATOR_NAME } from "@/lib/site-contact"

export const metadata = publicPageMetadata(
  "Kontakt, podrška i ispravke",
  "Kontakt sa urednikom sajta GitarAkordi za pitanja, ispravke sadržaja, zahteve u vezi sa nalogom i poslovnu saradnju.",
  "/kontakt",
)

export default function KontaktPage() {
  return (
    <section className="mx-auto max-w-3xl py-10 leading-relaxed">
    <PageSchema sr={{ title: "Kontakt", path: "/kontakt" }}  />
      <h1 className="mb-6 text-2xl font-bold"><UiText text="Kontakt" /></h1>
      <Link href="/o-nama" className="ui-button mb-6"><UiText text="O nama" /><ArrowRight aria-hidden="true" /></Link>
      <p><UiText text="Sajt vodi" /> <span translate="no">{PUBLIC_OPERATOR_NAME}</span>.</p>
      <p><UiText text="Fizičko lice, Srbija." /></p>
      <p className="mt-3"><UiText text="Za pitanja o sajtu, ispravke sadržaja i zahteve u vezi sa nalogom piši na:" /></p>
      <a href={CONTACT_MAILTO} className="my-5 inline-flex max-w-full items-center gap-2 text-sm text-blue-500 underline underline-offset-2">
        <Mail size={18} className="shrink-0" aria-hidden="true" />
        <span className="break-all">{PUBLIC_CONTACT_EMAIL}</span>
      </a>
      <p className="text-sm text-gray-400"><UiText text="Ne šalji mejlom JMBG, lozinke, podatke kartice ili skenirane lične dokumente." /></p>
      <p className="mt-4 flex flex-wrap gap-x-5 gap-y-3 text-sm">
        <Link href="/privatnost" className="underline">Politika privatnosti</Link>
        <Link href="/brisanje-naloga" className="underline">Zahtev za brisanje naloga i podataka</Link>
      </p>
      <div className="mt-8 border-t border-gray-700 pt-6">
        <h2 className="mb-3 text-lg font-semibold"><GuideText text={{ sr: "Poslovna saradnja", en: "Business partnerships" }} /></h2>
        <p><GuideText text={{ sr: "Prodavnice muzičke opreme, škole gitare i drugi partneri mogu nam poslati predlog saradnje.", en: "Music equipment shops, guitar schools and other partners can send us a partnership proposal." }} /></p>
        <Link href="/oglasavanje" prefetch={false} className="mt-3 inline-block text-blue-500 underline"><UiText text="Oglašavanje i saradnja" /></Link>
      </div>
      <div className="mt-8 border-t border-gray-700 pt-6">
        <h2 className="mb-3 text-lg font-semibold"><UiText text="Sporan sadržaj" /></h2>
        <p><UiText text="Za prijavu povrede autorskih prava ili privatnosti navedi tačan link i opis problema." /></p>
        <Link href="/prijava-povrede" className="mt-3 inline-block text-blue-500 underline"><UiText text="Prijava povrede prava" /></Link>
        <p className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <Link href="/foto-izvori" className="underline"><UiText text="Izvori fotografija" /></Link>
          <Link href="/wiki-izvori" className="underline"><UiText text="Izvori biografija i diskografija" /></Link>
        </p>
      </div>
    </section>
  )
}
