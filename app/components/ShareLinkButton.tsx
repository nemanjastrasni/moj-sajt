"use client"

import { useRef, useState } from "react"
import { Copy, Share2 } from "lucide-react"
import { copyMusicText, shareCancelled } from "@/lib/music/share"
import { pageShareUrl } from "@/lib/navigation/share"
import PlaylistDialog from "./PlaylistDialog"
import { useI18n } from "./UiText"

type Props = {
  label: string
  path?: string
  title?: string
  iconOnly?: boolean
}

export default function ShareLinkButton({ label, path, title, iconOnly }: Props) {
  const { t } = useI18n()
  const [link, setLink] = useState<{ url: string; title: string; canShare: boolean } | null>(null)
  const [notice, setNotice] = useState("")
  const [busy, setBusy] = useState(false)
  const field = useRef<HTMLInputElement>(null)

  function open() {
    const data = { url: pageShareUrl(new URL(window.location.href), path), title: title ?? document.title }
    setNotice("")
    setLink({ ...data, canShare: typeof navigator.share === "function" && (navigator.canShare?.(data) ?? true) })
  }

  async function copy(url: string) {
    setBusy(true)
    try {
      if (await copyMusicText(url, navigator.clipboard)) {
        setNotice("Link je kopiran.")
      } else {
        field.current?.focus()
        field.current?.select()
        setNotice("Link je označen. Možeš da ga kopiraš ručno.")
      }
    } finally {
      setBusy(false)
    }
  }

  async function share(data: ShareData) {
    setBusy(true)
    setNotice("")
    try {
      await navigator.share(data)
    } catch (error) {
      if (!shareCancelled(error)) setNotice("Deljenje nije uspelo. Možeš da kopiraš link.")
    } finally {
      setBusy(false)
    }
  }

  return <>
    <button
      type="button"
      className={iconOnly
        ? "inline-flex size-11 shrink-0 items-center justify-center rounded hover:bg-[var(--control-hover)] focus-visible:outline-2 focus-visible:outline-[var(--control-focus)]"
        : "ui-button"}
      title={t(label)}
      aria-label={t(label)}
      aria-haspopup="dialog"
      onClick={open}
    >
      <Share2 size={18} aria-hidden="true" />
      {!iconOnly && t(label)}
    </button>
    {link && <PlaylistDialog title={label} busy={busy} close={() => setLink(null)}>
      <label className="my-4 grid gap-2 text-sm">
        {t("Link za deljenje")}
        <input ref={field} className="ui-input" type="url" value={link.url} readOnly translate="no" />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="ui-button" disabled={busy} onClick={() => void copy(link.url)}>
          <Copy aria-hidden="true" />{t("Kopiraj link")}
        </button>
        {link.canShare && <button type="button" className="ui-button" disabled={busy}
          onClick={() => void share({ title: link.title, url: link.url })}>
          <Share2 aria-hidden="true" />{t("Podeli preko telefona / uređaja")}
        </button>}
      </div>
      <p className="mt-2 text-sm" role="status">{t(notice)}</p>
    </PlaylistDialog>}
  </>
}
