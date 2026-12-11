import { prepareSongQuery } from "../songSearch"

const proposalPath = "/predlozi-pesmu"

export function requestTitle(value: string | string[] | undefined): string {
  if (typeof value !== "string" || /[\u0000-\u001f\u007f]/.test(value)) return ""
  try { return prepareSongQuery(value)?.query ?? "" }
  catch { return "" }
}

export function songRequestHref(title: string): string {
  return title ? proposalPath + "?" + new URLSearchParams({ naziv: title }) : proposalPath
}
