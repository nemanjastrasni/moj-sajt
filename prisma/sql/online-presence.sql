CREATE TABLE IF NOT EXISTS public.online_presence (
  visitor_id TEXT PRIMARY KEY,
  user_id TEXT,
  last_seen TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  country_code TEXT
);
ALTER TABLE public.online_presence ADD COLUMN IF NOT EXISTS country_code TEXT;
CREATE INDEX IF NOT EXISTS online_presence_last_seen_idx ON public.online_presence (last_seen);

-- One timestamp per account, independent of browser cookies and short-lived rows.
CREATE TABLE IF NOT EXISTS public.user_last_presence (
  user_id TEXT PRIMARY KEY REFERENCES public."User"(id) ON DELETE CASCADE,
  last_seen TIMESTAMPTZ NOT NULL
);
INSERT INTO public.user_last_presence (user_id, last_seen)
SELECT p.user_id, MAX(p.last_seen) FROM public.online_presence p
INNER JOIN public."User" u ON u.id = p.user_id
WHERE NOT u.banned GROUP BY p.user_id
ON CONFLICT (user_id) DO UPDATE SET last_seen = GREATEST(user_last_presence.last_seen, EXCLUDED.last_seen);
