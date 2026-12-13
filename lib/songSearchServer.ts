import { Prisma } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import { foldSearchText, searchPhrase, searchPhrases, similarSearchCost, SEARCH_CANDIDATE_LIMIT, type SearchCandidate, type prepareSongQuery } from "./songSearch"
import { slugify } from "./until/slug"

export function foldedSearchSql(column: Prisma.Sql) {
  // Fixed SQL literals match the expression indexes, including generic prepared plans.
  return Prisma.sql`replace(regexp_replace(normalize(lower(${column}), NFD), '[̀-ͯ]', '', 'g'), 'đ', 'dj')`
}
const literalLike = (value: string) => value.replace(/[\\%_]/g, "\\$&")
export function canonicalSearchSql(column: Prisma.Sql) {
  const singles = "абвгдежзијклмнопрстћуфхцчш"
  const transliterated = Prisma.sql`translate(replace(replace(replace(replace(${foldedSearchSql(column)}, 'ђ', 'dj'), 'љ', 'lj'), 'њ', 'nj'), 'џ', 'dz'), ${singles}, ${foldSearchText(singles)})`
  const acronym = Prisma.sql`regexp_replace(${transliterated}, '\\m([a-z])\\.(?=[a-z](\\.|\\M))', '\\1', 'g')`
  const apostrophes = Prisma.sql`replace(replace(replace(${acronym}, '''', ''), '’', ''), chr(96), '')`
  return Prisma.sql`btrim(regexp_replace(regexp_replace(${apostrophes}, '[-–—/.,:;()!?]+', ' ', 'g'), '[[:space:]]+', ' ', 'g'))`
}
export function normalizedSearchQuery(search: NonNullable<ReturnType<typeof prepareSongQuery>>) {
  const title = canonicalSearchSql(Prisma.sql`s.title`), artist = canonicalSearchSql(Prisma.sql`a.name`)
  const phrase = searchPhrase(search.query), phraseLike = literalLike(phrase) + "%"
  const terms = search.terms.map(term => {
    const text = "%" + literalLike(foldSearchText(term)) + "%", slug = slugify(term)
    // Keep each OR within one table so PostgreSQL can use its trigram indexes.
    // Intersect per-word candidates to preserve mixed title/artist searches.
    return Prisma.sql`s.id IN (
      SELECT ts.id FROM public."Song" ts WHERE ${foldedSearchSql(Prisma.sql`ts.title`)} LIKE ${text}${slug ? Prisma.sql` OR ts.slug ILIKE ${"%" + literalLike(slug) + "%"}` : Prisma.empty}
      UNION
      SELECT ts.id FROM public."Song" ts WHERE ts.title ~ '[Ѐ-ӿ''’./–—,:;()!?-]' AND ${canonicalSearchSql(Prisma.sql`ts.title`)} LIKE ${text}
      UNION
      SELECT aps.id FROM public."Artist" ta JOIN public."Song" aps ON aps."artistId" = ta.id
      WHERE ${foldedSearchSql(Prisma.sql`ta.name`)} LIKE ${text}${slug ? Prisma.sql` OR ta.slug ILIKE ${"%" + literalLike(slug) + "%"}` : Prisma.empty}
      UNION
      SELECT aps.id FROM public."Artist" ta JOIN public."Song" aps ON aps."artistId" = ta.id
      WHERE ta.name ~ '[Ѐ-ӿ''’./–—,:;()!?-]' AND ${canonicalSearchSql(Prisma.sql`ta.name`)} LIKE ${text}
    )`
  })
  return Prisma.sql`SELECT s.id, s.title, s.slug, coalesce(a.category, s.category) AS category, s.popularity,
      jsonb_build_object('name', a.name, 'slug', a.slug) AS artist
    FROM public."Song" s JOIN public."Artist" a ON a.id = s."artistId"
    WHERE ${Prisma.join(terms, " AND ")}
    ORDER BY CASE WHEN ${title} = ${phrase}${search.slug ? Prisma.sql` OR s.slug = ${search.slug}` : Prisma.empty} THEN 0
      WHEN ${artist} = ${phrase} THEN 1 WHEN ${title} LIKE ${phraseLike} THEN 2
      WHEN ${artist} LIKE ${phraseLike} THEN 3
      WHEN ${title} IN (${Prisma.join(searchPhrases(search.terms))}) THEN 4 ELSE 5 END,
      s.popularity DESC, s.title ASC, s.id ASC
    LIMIT ${SEARCH_CANDIDATE_LIMIT}`
}

// pg_trgm is already installed for the existing search indexes. Its namespace is
// discovered from PostgreSQL rather than assuming a deployment-specific search_path.
let namespace: Promise<string | null> | undefined
function trigramNamespace() {
  return namespace ??= prisma.$queryRaw<{ schema: string }[]>`SELECT n.nspname AS schema FROM pg_extension e JOIN pg_namespace n ON n.oid = e.extnamespace WHERE e.extname = 'pg_trgm'`
    .then(rows => rows[0]?.schema ?? null).catch(error => { namespace = undefined; throw error })
}

export function similarSearchQuery(search: NonNullable<ReturnType<typeof prepareSongQuery>>, schema: string) {
  if (!/^[a-z_][a-z0-9_]{0,62}$/.test(schema)) throw Error("Invalid trigram namespace")
  const similarity = Prisma.raw(`"${schema}".word_similarity`)
  const scores = search.terms.map(term => term.length < 4
    ? Prisma.sql`CASE WHEN title_key LIKE ${"%" + literalLike(term) + "%"} OR artist_key LIKE ${"%" + literalLike(term) + "%"} THEN 1.0 ELSE 0.0 END`
    : Prisma.sql`greatest(${similarity}(${term}, title_key), ${similarity}(${term}, artist_key))`)
  return Prisma.sql`WITH artists AS MATERIALIZED (
      SELECT a.id, a.name, a.slug, a.category, ${canonicalSearchSql(Prisma.sql`a.name`)} AS artist_key FROM public."Artist" a
    ), candidates AS MATERIALIZED (
      SELECT s.id, s.title, s.slug, coalesce(a.category, s.category) AS category, s.popularity,
        jsonb_build_object('name', a.name, 'slug', a.slug) AS artist,
        ${canonicalSearchSql(Prisma.sql`s.title`)} AS title_key, a.artist_key
      FROM public."Song" s JOIN artists a ON a.id = s."artistId"
    ) SELECT id, title, slug, category, popularity, artist FROM candidates
      WHERE ${Prisma.join(scores.map(score => Prisma.sql`${score} >= 0.25`), " AND ")}
      ORDER BY (${Prisma.join(scores, " + ")}) DESC, popularity DESC, title ASC, id ASC
      LIMIT 80`
}
export async function normalizedSongSearch(search: NonNullable<ReturnType<typeof prepareSongQuery>>) {
  const strict = await prisma.$queryRaw<SearchCandidate[]>(normalizedSearchQuery(search))
  if (strict.length || !search.terms.some(term => term.length >= 4) || search.terms.some(term => !/^[a-z0-9]+$/.test(term) || term.length > 40)) return strict
  const schema = await trigramNamespace()
  if (!schema) return []
  const similar = await prisma.$queryRaw<SearchCandidate[]>(similarSearchQuery(search, schema))
  return similar.map(song => ({ ...song, match: "similar" as const, searchCost: similarSearchCost(song, search.terms) })).filter(song => Number.isFinite(song.searchCost))
}
