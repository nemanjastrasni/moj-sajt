import DocumentShell, { metadata as sharedMetadata } from "@/app/components/DocumentShell"
export { viewport } from "@/app/components/DocumentShell"
export const metadata = { ...sharedMetadata, title: { default: "Guitar chords and song lyrics | GitarAkordi", template: "%s | GitarAkordi" }, description: "Find guitar chords and song lyrics, explore chord diagrams and guitar guides, transpose songs and build your own playlists and PDF songbooks." }
export default function EnglishLayout({ children }: { children: React.ReactNode }) {
  return <DocumentShell locale="en">{children}</DocumentShell>
}
