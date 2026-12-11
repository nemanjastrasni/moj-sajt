BEGIN;

CREATE TYPE public."PartnerAdCooperation" AS ENUM ('LINK_EXCHANGE', 'FREE_PROMOTION', 'PAID_AD');
CREATE TYPE public."PartnerAdFormat" AS ENUM ('TEXT', 'LOGO', 'BANNER');
CREATE TYPE public."PartnerAdPosition" AS ENUM ('HOME_TOP', 'HOME_PARTNERS', 'SONG_BOTTOM', 'CHORD_CATALOG', 'TUNER', 'DESKTOP_SIDE', 'FOOTER');

CREATE TABLE public."PartnerAd" (
  id uuid PRIMARY KEY,
  advertiser varchar(100) NOT NULL,
  title varchar(120) NOT NULL,
  description varchar(280) NOT NULL,
  "destinationUrl" varchar(1000) NOT NULL CHECK ("destinationUrl" LIKE 'https://%'),
  "buttonText" varchar(50) NOT NULL,
  cooperation public."PartnerAdCooperation" NOT NULL,
  format public."PartnerAdFormat" NOT NULL,
  media jsonb,
  "imageAlt" varchar(150) NOT NULL DEFAULT '',
  "startsAt" timestamptz(3),
  "endsAt" timestamptz(3),
  active boolean NOT NULL DEFAULT false,
  notes varchar(2000) NOT NULL DEFAULT '',
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  "archivedAt" timestamptz(3),
  "createdAt" timestamptz(3) NOT NULL DEFAULT now(),
  "updatedAt" timestamptz(3) NOT NULL DEFAULT now(),
  CHECK ("startsAt" IS NULL OR "endsAt" IS NULL OR "startsAt" < "endsAt"),
  CHECK (media IS NULL OR jsonb_typeof(media) = 'object'),
  CHECK (NOT active OR ("archivedAt" IS NULL AND (format = 'TEXT' OR media IS NOT NULL)))
);

CREATE INDEX "PartnerAd_active_archivedAt_endsAt_idx" ON public."PartnerAd" (active, "archivedAt", "endsAt");

CREATE TABLE public."PartnerAdPlacement" (
  "adId" uuid NOT NULL REFERENCES public."PartnerAd"(id) ON DELETE CASCADE ON UPDATE CASCADE,
  position public."PartnerAdPosition" NOT NULL,
  priority integer NOT NULL DEFAULT 0 CHECK (priority BETWEEN 0 AND 9999),
  "sortOrder" integer NOT NULL DEFAULT 0 CHECK ("sortOrder" BETWEEN 0 AND 9999),
  PRIMARY KEY ("adId", position)
);

CREATE TABLE public."PartnerAdDailyStat" (
  "adId" uuid NOT NULL REFERENCES public."PartnerAd"(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  position public."PartnerAdPosition" NOT NULL,
  day date NOT NULL,
  impressions bigint NOT NULL DEFAULT 0 CHECK (impressions >= 0),
  clicks bigint NOT NULL DEFAULT 0 CHECK (clicks >= 0),
  PRIMARY KEY ("adId", position, day)
);

CREATE INDEX "PartnerAdDailyStat_day_idx" ON public."PartnerAdDailyStat" (day);

CREATE TABLE public."PartnerAdStatBatch" (
  id uuid PRIMARY KEY,
  "createdAt" timestamptz(3) NOT NULL DEFAULT now()
);

CREATE INDEX "PartnerAdStatBatch_createdAt_idx" ON public."PartnerAdStatBatch" ("createdAt");

ALTER TABLE public."PartnerAd" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."PartnerAdPlacement" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."PartnerAdDailyStat" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."PartnerAdStatBatch" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."PartnerAd", public."PartnerAdPlacement", public."PartnerAdDailyStat",
  public."PartnerAdStatBatch" FROM PUBLIC, anon, authenticated;

COMMIT;
