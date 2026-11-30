import type { NextConfig } from "next";
import legacyRedirects from "./lib/seo/legacy-redirects.json";
import exactSongRedirects from "./lib/seo/exact-song-redirects.json";
import { domainRedirects } from "./lib/seo/domain.cjs";

const staticAssetFolders = [
  "artist-photos", "images", "brand", "chords_final", "chord_variants_final", "guide", "fonts", "pwa",
];
const staticAssetFile = ":file*.:extension(avif|css|eot|gif|ico|jpe?g|otf|png|svg|ttf|webp|woff2?)";

const nextConfig: NextConfig = {
  async redirects() {
    return [...domainRedirects(process.env), ...legacyRedirects, ...exactSongRedirects];
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  async headers() {
    return [
      ...(process.env.VERCEL_ENV === "preview" ? [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }] : []),
      ...staticAssetFolders.map(folder => ({
        source: "/" + folder + "/" + staticAssetFile,
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, s-maxage=604800" }],
      })),
      { source: "/images/optimized/" + staticAssetFile, headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/artist-photos/responsive/" + staticAssetFile, headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      ...["/admin/:path*", "/api/:path*", "/profile/:path*", "/favorite", "/plejliste/pesme-koje-znam", "/plejliste/top-user", "/signin", "/login", "/signup", "/predlozi-pesmu", "/moji-predlozi", "/listening-playlist/:path*"].map(source => ({ source, headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] })),
    ]
  },
};

export default nextConfig;
