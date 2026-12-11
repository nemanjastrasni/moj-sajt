"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import type { ComponentProps } from "react"

type Props = Pick<ComponentProps<typeof Link>, "children" | "className" | "translate"> & {
  hrefWithContext: string
}

export default function PublicCatalogSongLink({ hrefWithContext, ...props }: Props) {
  const router = useRouter()
  const [songHref] = hrefWithContext.split("?", 1)

  return <Link
    {...props}
    href={songHref}
    prefetch={false}
    onNavigate={event => {
      if (songHref === hrefWithContext) return
      event.preventDefault()
      router.push(hrefWithContext)
    }}
  />
}
