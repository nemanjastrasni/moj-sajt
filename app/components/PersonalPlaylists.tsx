"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useRef, useState } from "react"
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core"
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { ArrowDown, ArrowUp, Globe, GripVertical, LockKeyhole, Plus } from "lucide-react"
import { playlistRequest } from "@/lib/playlists/client"
import PlaylistActions from "./PlaylistActions"
import PlaylistNameDialog from "./PlaylistNameDialog"
import { CategoryLabel, useI18n } from "./UiText"
import styles from "./PlaylistClient.module.css"

export type PersonalPlaylist = { id: string; name: string; isPublic: boolean; category: string | null; songs: { song: { category: string } }[] }
export default function PersonalPlaylists({ playlists }: { playlists: PersonalPlaylist[] }) {
  const { t } = useI18n(), router = useRouter(), [create, setCreate] = useState(false), [query, setQuery] = useState("")
  const [manualOrder, setManualOrder] = useState<{ against: string; items: string[] } | null>(null)
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [notice, setNotice] = useState("")
  const sorting = useRef(false)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const orderKey = JSON.stringify(playlists.map(playlist => playlist.id))
  const positions = new Map((manualOrder?.against === orderKey ? manualOrder.items : playlists.map(playlist => playlist.id)).map((id, index) => [id, index]))
  const ordered = [...playlists].sort((left, right) => positions.get(left.id)! - positions.get(right.id)!)
  const found = ordered.filter(playlist => playlist.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
  const filtered = Boolean(query.trim())
  async function move(from: number, to: number) {
    if (sorting.current || filtered || from < 0 || to < 0 || from >= ordered.length || to >= ordered.length || from === to) return
    const previous = ordered.map(playlist => playlist.id), items = arrayMove(previous, from, to), before = manualOrder
    sorting.current = true; setBusy(true); setError(""); setNotice(""); setManualOrder({ against: orderKey, items })
    try {
      const result = await playlistRequest<{ items: string[] }>("/api/playlist/catalog-order", "PUT", { previous, items })
      if (!Array.isArray(result.items) || result.items.length !== items.length || items.some((id, index) => result.items[index] !== id)) throw Error("Promena nije uspela. Osvezi playlistu i pokusaj ponovo.")
      setNotice("Redosled je sacuvan.")
    } catch (cause) {
      setManualOrder(before)
      setError(cause instanceof Error ? cause.message : "Promena nije uspela. Proveri internet vezu.")
    } finally { sorting.current = false; setBusy(false); router.refresh() }
  }
  function dragEnd({ active, over }: DragEndEvent) {
    if (over) void move(ordered.findIndex(playlist => playlist.id === active.id), ordered.findIndex(playlist => playlist.id === over.id))
  }
  return <section className={styles.page}>
    <div className={styles.header}><h1>{t("Moje plejliste")}</h1><button type="button" className={styles.button} disabled={busy} onClick={() => setCreate(true)}><Plus />{t("Nova playlista")}</button></div>
    {playlists.length > 0 && <label className={styles.field}>{t("Pretrazi plejliste")}<input type="search" value={query} onChange={event => setQuery(event.target.value)} maxLength={120} /></label>}
    {!playlists.length && <p>{t("Nema playlisti.")}</p>}
    {playlists.length > 0 && !found.length && <p>{t("Nema rezultata.")}</p>}
    {error && <p className={styles.error} role="alert">{t(error)}</p>}
    <p className={styles.status} role="status">{busy ? t("Cuvam...") : t(notice)}</p>
    {playlists.length > 1 && <p className={styles.notice}>{t(filtered ? "Obrisi pretragu da promenis redosled plejlista." : "Prevuci plejlistu za rucicu ili koristi strelice. Redosled se cuva automatski.")}</p>}
    <DndContext id="personal-playlist-order" sensors={sensors} collisionDetection={closestCenter} onDragEnd={dragEnd} accessibility={{ screenReaderInstructions: { draggable: t("Za pomeranje pritisni razmak, promeni poziciju strelicama i ponovo pritisni razmak. Escape otkazuje pomeranje.") } }}>
      <SortableContext items={found.map(playlist => playlist.id)} strategy={verticalListSortingStrategy}>
        {found.map((playlist, index) => <PersonalPlaylistRow key={playlist.id} playlist={playlist} busy={busy} canSort={!filtered && ordered.length > 1 && !busy} first={index === 0} last={index === found.length - 1} move={direction => void move(index, index + direction)} />)}
      </SortableContext>
    </DndContext>
    {create && <PlaylistNameDialog close={() => setCreate(false)} save={async name => {
      const data = await playlistRequest<{ id: string; name: string }>("/api/playlist", "POST", { name, category: "mix" })
      if (typeof data.id !== "string" || data.name !== name) throw new Error("Promena nije uspela. Osvezi playlistu i pokusaj ponovo.")
      router.push(`/plejliste/${encodeURIComponent(data.id)}`); router.refresh()
    }} />}
  </section>
}

function PersonalPlaylistRow({ playlist, busy, canSort, first, last, move }: { playlist: PersonalPlaylist; busy: boolean; canSort: boolean; first: boolean; last: boolean; move: (direction: number) => void }) {
  const { t } = useI18n()
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: playlist.id, disabled: !canSort })
  const categories = [...new Set(playlist.songs.map(item => item.song.category))]
  const category = categories.length > 1 ? "mix" : categories[0] ?? playlist.category ?? "mix"
  return <div ref={setNodeRef} className={styles.row + " " + styles.catalogRow} data-playlist={playlist.id} data-dragging={isDragging} style={{ transform: CSS.Transform.toString(transform), transition }}>
    <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners} disabled={!canSort} className={styles.icon + " " + styles.drag} title={t("Promeni redosled plejlista")} aria-label={t("Promeni redosled plejlista") + ": " + playlist.name}><GripVertical aria-hidden="true" /></button>
    <Link href={`/plejliste/${playlist.id}`} prefetch={false}><strong translate="no">{playlist.name}</strong><span className={styles.meta}>{playlist.songs.length}{" "}{t("pesama")}{" · "}<CategoryLabel value={category} /></span></Link>
    <span className={styles.visibility} title={t(playlist.isPublic ? "Javna" : "Privatna")}>{playlist.isPublic ? <Globe /> : <LockKeyhole />}<span>{t(playlist.isPublic ? "Javna" : "Privatna")}</span></span>
    <div className={styles.actions + " " + styles.catalogActions}>
      <button type="button" className={styles.icon} disabled={!canSort || first} onClick={() => move(-1)} title={t("Pomeri plejlistu gore")} aria-label={t("Pomeri plejlistu gore") + ": " + playlist.name}><ArrowUp aria-hidden="true" /></button>
      <button type="button" className={styles.icon} disabled={!canSort || last} onClick={() => move(1)} title={t("Pomeri plejlistu dole")} aria-label={t("Pomeri plejlistu dole") + ": " + playlist.name}><ArrowDown aria-hidden="true" /></button>
      <PlaylistActions id={playlist.id} name={playlist.name} disabled={busy} />
    </div>
  </div>
}
