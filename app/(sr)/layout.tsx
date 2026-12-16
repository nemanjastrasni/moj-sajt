import DocumentShell from "@/app/components/DocumentShell"
export { metadata, viewport } from "@/app/components/DocumentShell"
export default function SerbianLayout({ children }: { children: React.ReactNode }) {
  return <DocumentShell locale="sr">{children}</DocumentShell>
}
