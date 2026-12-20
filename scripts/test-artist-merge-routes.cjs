/* eslint-disable @typescript-eslint/no-require-imports -- Isolated route and transaction boundaries. */
require('ts-node').register({ transpileOnly: true, compilerOptions: { module: 'CommonJS', moduleResolution: 'Node', jsx: 'react-jsx' } });
const {SubmissionError}=require('../lib/submissions/errors.ts');
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict'), Module = require('node:module'), path = require('node:path'), { Prisma } = require('@prisma/client');
let allowed, originOK, refreshes, output, requests, records, song, target, currentArtist, rawReads, txAttempts, serializationFailures, committed;
let indexNowBatches;
const prisma = {
    $queryRawUnsafe: async (sql, key) => { rawReads++; return records[key] ? [records[key]] : []; },
    artist: { findUnique: async () => target, findFirst: async ({ where }) => currentArtist?.slug === where.slug && currentArtist?.category === where.category ? currentArtist : null }, song: { findUnique: async () => song },
    $transaction: async (work, options) => { txAttempts++; assert.equal(options.isolationLevel, 'Serializable'); if (serializationFailures-- > 0)
        throw new Prisma.PrismaClientKnownRequestError('retry', { code: 'P2034', clientVersion: 'test' }); return work({}); },
};
const original = Module._load;
Module._load = function (request, parent, main) {
    if (request === '@/lib/prisma')
        return { prisma };
    if (request === '@/lib/seo/indexnow')
        return { ...require('../lib/seo/indexnow.ts'), queueIndexNow: paths => indexNowBatches.push(paths.filter(Boolean)) };
    if (request === '@/lib/adminSongs/server')
        return { requireSongAdmin: async () => { if (!allowed)
                throw new SubmissionError(403,'forbidden'); return { id: 'admin' }; }, adminSongBody: async (req) => { if (!originOK)
                throw new SubmissionError(403,'origin'); return req.json(); }, adminSongFailure: e => Response.json({ error: e.message }, { status: e.status || 503 }) };
    if (request === '@/lib/adminContent/server')
        return { refreshArtistContent: (...args) => refreshes.push(args) };
    if (request === '@/lib/adminContent/merge')
        return { mergeArtists: async (...args) => { requests.push(args); return output; } };
    if (request === 'react') {
        return { ...original.call(this, request, parent, main), cache: f => f };
    }
    if (request === 'next/navigation')
        return { permanentRedirect: href => { throw Object.assign(Error('redirect'), { href, status: 308 }); } };
    if (request === '@/scripts/lib/artist-merge.cjs')
        return { validate: x => x, load: async () => ({}), plan: () => ({}), preview: () => ({ version: 'v' }), apply: async () => {
            committed++;
            return {
                source: { slug: 'old', category: 'domace', bio: 'Existing biography' },
                target: { id: 'target', slug: 'new', category: 'domace' },
                moves: [{ oldSlug: 'same', slug: 'same-2' }],
                targetContent: { bio: 'Merged biography' },
            };
        } };
    if (request.startsWith('@/'))
        request = path.join(__dirname, '..', request.slice(2));
    return original.call(this, request, parent, main);
};
let route, redirects, service, infoRoute;
try {
    route = require('../app/api/admin/artists/merge/route.ts');
    redirects = require('../lib/artists/mergeRedirect.ts');
    service = require('../lib/adminContent/merge.ts');
    infoRoute = require('../app/(sr)/pesme/[category]/[artist]/info/route.ts');
}
finally {
    Module._load = original;
}
beforeEach(() => { allowed = true; originOK = true; refreshes = []; requests = []; output = { preview: { version: 'v' } }; records = {}; song = null; target = null; currentArtist = null; rawReads = 0; txAttempts = 0; serializationFailures = 0; committed = 0; indexNowBatches = []; });
const post = () => route.POST(new Request('https://example.com/api/admin/artists/merge', { method: 'POST', body: '{"action":"preview"}' }));
test('preview is private and performs no cache invalidation; apply refreshes both artists', async () => { let r = await post(); assert.equal(r.status, 200); assert.equal(r.headers.get('cache-control'), 'private, no-store'); assert.equal(refreshes.length, 0); output = { result: { source: { slug: 'old' }, target: { slug: 'new' } } }; r = await post(); assert.equal(r.status, 200); assert.deepEqual(refreshes, [[output.result.source, output.result.target]]); });
test('anonymous or cross-origin requests never reach the merge service', async () => { allowed = false; assert.equal((await post()).status, 403); allowed = true; originOK = false; assert.equal((await post()).status, 403); assert.equal(requests.length, 0); });
test('serialization retries notify old and new public URLs once, only after the merge', async () => {
    await service.mergeArtists('admin', { action: 'preview' });
    assert.deepEqual(indexNowBatches, []);
    txAttempts = 0;
    serializationFailures = 2;
    const output = await service.mergeArtists('admin', { action: 'apply' });
    assert.equal(txAttempts, 3);
    assert.equal(committed, 1);
    assert.equal(output.result.moves, undefined);
    assert.equal(output.result.targetContent, undefined);
    assert.equal(indexNowBatches.length, 1);
    assert.deepEqual([...new Set(indexNowBatches[0])], [
        '/pesme/domace/old', '/biografija/domace/old', '/pesme/domace/new', '/biografija/domace/new',
        '/pesme/domace/old/same', '/pesme/domace/new/same-2',
    ]);
});
test('unknown slugs remain 404 candidates; invalid categories never query merge history', async () => { assert.equal(await redirects.mergedArtistHref('narodne', 'missing'), null); assert.equal(rawReads, 1); assert.equal(await redirects.mergedArtistHref('private', 'anything'), null); assert.equal(rawReads, 1); });
test('old song links follow the song ID after collision renaming and future artist moves', async () => { records['artist-merge:narodne/lexington'] = { subjectId: 'target', target: { category: 'narodne', slug: 'lexington-band' }, moves: [{ id: 'song', oldSlug: 'same' }] }; song = { slug: 'same-2', artist: { category: 'narodne', slug: 'lexington-band' } }; assert.equal(await redirects.mergedArtistHref('narodne', 'lexington', 'song', 'same'), '/pesme/narodne/lexington-band/same-2'); assert.equal(await redirects.mergedArtistHref('narodne', 'lexington', 'song', 'unknown'), null); await assert.rejects(redirects.redirectMergedArtist('narodne', 'lexington', 'song', 'same'), e => e.status === 308); });
test('artist, biography and info links follow repeated merges, with cycle protection', async () => { records['artist-merge:narodne/lexington'] = { subjectId: 'target', target: { category: 'narodne', slug: 'lexington-band' }, moves: [] }; target = { category: 'narodne', slug: 'lexington-band' }; assert.equal(await redirects.mergedArtistHref('narodne', 'lexington', 'bio'), '/biografija/narodne/lexington-band'); assert.equal(await redirects.mergedArtistHref('narodne', 'lexington', 'info'), '/pesme/narodne/lexington-band'); target = null; records['artist-merge:narodne/lexington-band'] = records['artist-merge:narodne/lexington']; assert.equal(await redirects.mergedArtistHref('narodne', 'lexington'), null); });

test('legacy info URLs redirect straight to the current canonical with their query parameters', async () => {
    const get = (slug, search = '') => infoRoute.GET(new Request(`https://example.com/pesme/narodne/${slug}/info${search}`), { params: Promise.resolve({ category: 'narodne', artist: slug }) });
    currentArtist = { category: 'narodne', slug: 'novi', bioShort: 'Izvođač ima sadržaj na biografiji.' };
    const found = await get('novi', '?utm_source=stari-link');
    assert.equal(found.status, 308);
    assert.equal(found.headers.get('location'), '/biografija/narodne/novi?utm_source=stari-link');
    assert.equal(await found.text(), '');
    assert.equal(rawReads, 0);

    records['artist-merge:narodne/stari'] = { subjectId: 'target', target: { category: 'narodne', slug: 'novi' }, moves: [] };
    target = currentArtist;
    const merged = await get('stari');
    assert.equal(merged.status, 308);
    assert.equal(merged.headers.get('location'), '/biografija/narodne/novi');

    currentArtist.bioShort = 'Biografija nije dostupna.';
    assert.equal((await get('novi')).headers.get('location'), '/pesme/narodne/novi');
    assert.equal((await get('stari')).headers.get('location'), '/pesme/narodne/novi');
    assert.equal((await get('nepoznat')).status, 404);
});
test('old song redirects retain playlist and player query parameters', async () => { records['artist-merge:narodne/lexington'] = { subjectId: 'target', target: { category: 'narodne', slug: 'lexington-band' }, moves: [{ id: 'song', oldSlug: 'same' }] }; song = { slug: 'same-2', artist: { category: 'narodne', slug: 'lexington-band' } }; await assert.rejects(redirects.redirectMergedArtist('narodne', 'lexington', 'song', 'same', { playlist: '/plejliste/list', play: '1' }), e => e.href === '/pesme/narodne/lexington-band/same-2?playlist=%2Fplejliste%2Flist&play=1'); });
