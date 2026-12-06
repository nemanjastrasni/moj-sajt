import { sitemapFailure, sitemapIndex, sitemapResponse } from "@/lib/seo/sitemaps"
export const dynamic = "force-dynamic"
export async function GET(request: Request) {
  try { return sitemapResponse(await sitemapIndex(), request.headers.get("If-None-Match")) }
  catch { return sitemapFailure() }
}
