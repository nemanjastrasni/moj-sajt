"use client"

import { useId, useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Ban, Unlock } from "lucide-react"
import styles from "../songs/AdminSongs.module.css"

export default function UserBlockButton({ user }: { user: { id: string; name: string | null; email: string | null; banned: boolean } }) {
  const router = useRouter()
  const dialog = useRef<HTMLDialogElement>(null), titleId = useId()
  const [busy, setBusy] = useState(false), [error, setError] = useState("")
  const [refreshing, startRefresh] = useTransition()
  const pending = busy || refreshing
  const label = user.banned ? "Odblokiraj" : "Blokiraj"
  const Icon = user.banned ? Unlock : Ban

  async function changeStatus() {
    if (pending) return
    setBusy(true); setError("")
    try {
      const response = await fetch(`/api/admin/users/${user.banned ? "unban" : "ban"}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id }), signal: AbortSignal.timeout(20000),
      })
      const result = await response.json()
      if (!response.ok || result?.ok !== true) throw new Error(result?.error || "Izmena nije uspela. Osveži spisak i pokušaj ponovo.")
      dialog.current?.close()
      startRefresh(() => router.refresh())
    } catch (cause) {
      setError(cause instanceof Error && cause.name !== "TimeoutError" && cause.name !== "TypeError" && cause.name !== "SyntaxError" ? cause.message : "Nije moguće potvrditi izmenu. Osveži spisak pre ponovnog pokušaja.")
    } finally { setBusy(false) }
  }

  return <div className="min-w-0">
    <button type="button" disabled={pending} className={styles.button + " " + (user.banned ? styles.primary : styles.danger)} onClick={() => { setError(""); dialog.current?.showModal() }}><Icon aria-hidden="true" />{pending ? "Čuvam..." : label}</button>
    <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId} onCancel={event => { if (pending) event.preventDefault() }}>
      <h2 id={titleId}>{user.banned ? "Odblokirati nalog?" : "Blokirati nalog?"}</h2>
      <p>{user.email || user.name || user.id}</p>
      <p>{user.banned ? "Korisnik će ponovo dobiti pristup nalogu i vratiti se među aktivne naloge." : "Korisniku će biti onemogućen pristup nalogu. Nalog će preći u blokirane, odakle ga možeš odblokirati. Pesme i plejliste neće biti obrisane."}</p>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <div className={styles.actions}>
        <button type="button" autoFocus disabled={pending} className={styles.button} onClick={() => dialog.current?.close()}>Otkaži</button>
        <button type="button" disabled={pending} className={styles.button + " " + (user.banned ? styles.primary : styles.danger)} onClick={() => void changeStatus()}><Icon aria-hidden="true" />{pending ? "Čuvam..." : label}</button>
      </div>
    </dialog>
  </div>
}
