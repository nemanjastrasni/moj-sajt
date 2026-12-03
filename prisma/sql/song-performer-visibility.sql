ALTER TABLE public."SongPerformer"
  ADD COLUMN IF NOT EXISTS "showOnArtistPage" boolean NOT NULL DEFAULT true;
