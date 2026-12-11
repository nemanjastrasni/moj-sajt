-- Run as the database owner before enabling SEARCH_ANALYTICS_ENABLED.
BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE TABLE IF NOT EXISTS public."SearchAnalyticsDaily" (
  day date PRIMARY KEY,
  confirmed integer NOT NULL DEFAULT 0 CHECK (confirmed >= 0),
  "withoutResults" integer NOT NULL DEFAULT 0 CHECK ("withoutResults" BETWEEN 0 AND confirmed)
);
CREATE TABLE IF NOT EXISTS public."SearchAnalyticsReceipt" (
  id uuid PRIMARY KEY,
  "acceptedAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "SearchAnalyticsReceipt_acceptedAt_idx" ON public."SearchAnalyticsReceipt" ("acceptedAt");

ALTER TABLE public."SearchAnalyticsDaily" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."SearchAnalyticsReceipt" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."SearchAnalyticsDaily", public."SearchAnalyticsReceipt" FROM PUBLIC;
DO $block$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON public."SearchAnalyticsDaily", public."SearchAnalyticsReceipt" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON public."SearchAnalyticsDaily", public."SearchAnalyticsReceipt" FROM authenticated;
  END IF;
END $block$;
COMMIT;
