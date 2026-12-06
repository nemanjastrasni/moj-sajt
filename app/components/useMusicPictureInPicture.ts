"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { flushSync } from "react-dom"

type PictureInPictureAPI = { requestWindow: (options: { width: number; height: number }) => Promise<Window> }

export function useMusicPictureInPicture(active: boolean) {
  const [supported, setSupported] = useState(false)
  const [pipWindow, setPipWindow] = useState<Window | null>(null)
  const [pipDocument, setPipDocument] = useState<Document | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const current = useRef<Window | null>(null)
  const pending = useRef(false)
  const available = useRef(active)
  const mounted = useRef(false)

  const close = useCallback(() => {
    const opened = current.current
    current.current = null
    // Unmount the player while its document is still available to save playback.
    flushSync(() => { setPipWindow(null); setPipDocument(null) })
    opened?.close()
  }, [])

  useEffect(() => {
    mounted.current = true
    setSupported(Boolean((window as Window & { documentPictureInPicture?: PictureInPictureAPI }).documentPictureInPicture?.requestWindow))
    return () => { mounted.current = false; current.current?.close(); current.current = null }
  }, [])

  useEffect(() => {
    available.current = active
    if (!active) {
      const opened = current.current
      current.current = null
      opened?.close()
      setPipWindow(null)
      setPipDocument(null)
    }
  }, [active])

  const open = useCallback(async (title: string) => {
    const api = (window as Window & { documentPictureInPicture?: PictureInPictureAPI }).documentPictureInPicture
    if (!api || pending.current || current.current || !available.current) return
    pending.current = true
    setBusy(true)
    setError(false)
    let opened: Window | null = null
    try {
      opened = await api.requestWindow({ width: 400, height: 480 })
      if (!mounted.current || !available.current) { opened.close(); return }
      const ownedWindow = opened
      current.current = opened
      opened.document.title = title
      opened.document.body.style.cssText = "margin:0;height:100vh"
      // A served same-origin document supplies YouTube's required HTTP Referer.
      // about:blank PiP documents otherwise fail playback with YouTube error 153.
      const frame = opened.document.createElement("iframe")
      frame.title = title
      frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"
      frame.style.cssText = "display:block;width:100%;height:100%;border:0"
      const target = await new Promise<Document>((resolve, reject) => {
        const timer = window.setTimeout(() => reject(Error("Player document timed out")), 15000)
        const closed = () => {
          window.clearTimeout(timer)
          reject(new DOMException("Player window closed", "AbortError"))
          if (current.current !== ownedWindow) return
          current.current = null
          if (mounted.current) flushSync(() => { setPipWindow(null); setPipDocument(null) })
        }
        ownedWindow.addEventListener("pagehide", closed, { once: true })
        frame.addEventListener("load", () => {
          window.clearTimeout(timer)
          const doc = frame.contentDocument
          if (doc?.location.pathname === "/music-player-frame") resolve(doc)
          else reject(Error("Player document unavailable"))
        }, { once: true })
        frame.src = new URL("/music-player-frame", window.location.origin).href
        ownedWindow.document.body.appendChild(frame)
      })
      if (!mounted.current || !available.current || opened.closed) { opened.close(); return }
      target.title = title
      target.documentElement.lang = document.documentElement.lang
      target.documentElement.className = document.documentElement.className
      Object.assign(target.documentElement.dataset, document.documentElement.dataset)
      target.body.className = document.body.className
      // Copy linked CSS as well as development style tags into the separate document.
      document.querySelectorAll('link[rel="stylesheet"], style').forEach(node => target.head.appendChild(node.cloneNode(true)))
      const style = target.createElement("style")
      const computed = getComputedStyle(document.documentElement)
      const variables = Array.from(computed).filter(name => name.startsWith("--")).map(name => `${name}:${computed.getPropertyValue(name)};`).join("")
      style.textContent = `:root{${variables}}body{margin:0;padding:12px;background:var(--control-bg);color:var(--control-ink)}`
      target.head.appendChild(style)
      setPipDocument(target)
      setPipWindow(opened)
    } catch (cause) {
      current.current = null
      opened?.close()
      if (mounted.current && !(cause instanceof DOMException && cause.name === "AbortError")) setError(true)
    } finally {
      pending.current = false
      if (mounted.current) setBusy(false)
    }
  }, [])

  return { supported, pipWindow, pipDocument, busy, error, open, close }
}
