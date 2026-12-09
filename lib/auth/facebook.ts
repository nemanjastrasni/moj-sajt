import FacebookProvider from "next-auth/providers/facebook"

export function getFacebookCredentials(env = process.env) {
  const clientId = env.FACEBOOK_CLIENT_ID?.trim()
  const clientSecret = env.FACEBOOK_CLIENT_SECRET?.trim()
  return clientId && clientSecret ? { clientId, clientSecret } : null
}

export function facebookProvider(credentials: { clientId: string; clientSecret: string }) {
  // The NextAuth v4 defaults reference an obsolete version of the Graph API.
  const graph = "https://graph.facebook.com/v27.0"
  return FacebookProvider({
    ...credentials,
    authorization: { url: "https://www.facebook.com/v27.0/dialog/oauth", params: { scope: "public_profile" } },
    token: `${graph}/oauth/access_token`,
    userinfo: { url: `${graph}/me`, params: { fields: "id" } },
    checks: ["state"],
    profile: ({ id }) => ({ id, email: null, name: null, image: null }),
  })
}

export function facebookProfileId(profile: unknown, providerAccountId: string) {
  if (!profile || typeof profile !== "object" || !("id" in profile)) return null
  return typeof profile.id === "string" && /^\d+$/.test(profile.id) && profile.id === providerAccountId ? profile.id : null
}
