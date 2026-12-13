-- Additive and repeatable. NULL preserves the previous newest-first order.
ALTER TABLE public."Playlist" ADD COLUMN IF NOT EXISTS "position" INTEGER;
