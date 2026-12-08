import { withAuth, type NextRequestWithAuth } from "next-auth/middleware"
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server"
import { chordRoot } from "./lib/seo/catalog"

const adminMiddleware = withAuth(
  function middleware(req) {
    const token = req.nextauth.token
    // ako nije admin → kući
    if (token?.role !== "admin") {
      return NextResponse.redirect(new URL("/", req.url))
    }
  },
  {
    callbacks: {
      authorized: ({ token }) => {
        // mora biti ulogovan da bi middleware uopšte prošao
        return !!token
      },
    },
  }
)

export default function middleware(request: NextRequest, event: NextFetchEvent) {
  const pathname = request.nextUrl.pathname
  const chord = /^\/akordi\/([^/]+)$/i.exec(pathname)
  if (chord) {
    const root = chordRoot(chord[1])
    if (root) {
      const canonical = `/akordi/${encodeURIComponent(root)}`
      if (pathname !== canonical) {
        const destination = request.nextUrl.clone()
        destination.pathname = canonical
        return NextResponse.redirect(destination, 308)
      }
    }
    return NextResponse.next()
  }
  // withAuth adds nextauth before it invokes the admin callback.
  return adminMiddleware(request as NextRequestWithAuth, event)
}

export const config = {
  matcher: ["/admin/:path*", "/akordi/:root"],
}
