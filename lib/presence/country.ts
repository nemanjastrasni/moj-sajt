import { countryCode } from "./model"

// Only read country metadata supplied by the hosting edge. Never infer it from
// the profile, browser language or an untrusted client-supplied IP address.
export function requestCountry(request: Request) {
  if (process.env.VERCEL === "1") return countryCode(request.headers.get("x-vercel-ip-country"))
  if (process.env.RENDER === "true") return countryCode(request.headers.get("cf-ipcountry"))
  return null
}
