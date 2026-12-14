const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const originalLoad = Module._load;
Module._load = function(id, parent, main) {
  return originalLoad.call(this, id.startsWith('@/') ? path.join(root, 'src', id.slice(2)) : id, parent, main);
};
Module._extensions['.ts'] = (mod, file) => mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: 1, target: 9 } }).outputText, file);

const { buildMoodboardPresentation, placePresentationImage, presentationImages, reorderPresentationPages, saveMoodboardPresentation, setPresentationLayout, suggestedImages } = require('../src/lib/moodboard-presentations.ts');
const { presentationCopy, presentationScene, quickBoardScenes } = require('../src/lib/moodboard-presentation-pages.ts');
const { addEventFileRecords, eventFileFolders, moodboardPresentationsFolder } = require('../src/lib/event-files.ts');
const { withReviewPresentation } = require('../src/lib/moodboard-presentation-demo.ts');

const now = '2026-12-04T10:00:00.000Z';
const board = (id, options = {}) => ({ id, title: id, source: 'planner', createdAt: now, updatedAt: now, activity: [], ...options });
const photo = (id, options = {}) => ({ id, title: id, image: `/${id}.jpg`, imageCategory: 'Reception', boardId: 'reception', ...options });
const event = {
  id: 'test-event', name: 'Reception', tier: 'premium', date: '2026-12-21', createdAt: now, image: '/cover.jpg', budget: '999999999',
  moodboardBoards: [board('reception'), board('venue'), board('archived', { archivedAt: now })],
  sections: { moodboard: [
    photo('approved', { imageFeedback: 'approved', imageAddedBy: 'Amaka', comments: [{ body: 'Private comment ₦220,000' }] }),
    photo('liked', { imageLiked: true, imagePinned: true }),
    photo('blocked', { imageFeedback: 'not-this', imageLiked: true }),
    photo('archived', { imageArchivedAt: now }),
    photo('old-board', { boardId: 'archived' }),
    photo('table'), photo('chairs'), photo('linen'),
    photo('stage', { boardId: 'venue', imageCategory: 'Venue' }),
  ] },
};
const input = { title: 'Design proposal', recipient: 'Chidinma', boardIds: ['reception', 'venue'], auto: true, selection: 'everything' };
let id = 0;
const makeId = () => `id-${++id}`;
const photos = presentationImages(event);
assert.deepEqual(suggestedImages(photos, 'liked').map(p => p.id), ['liked', 'approved']);
assert.deepEqual(suggestedImages(photos, 'approved').map(p => p.id), ['approved']);
assert(!photos.some(p => ['blocked', 'archived', 'old-board'].includes(p.id)));

const deck = buildMoodboardPresentation(event, input, makeId, now);
assert.deepEqual(deck.pages.map(p => [p.title, p.layout]), [['Reception', 4], ['Reception', 1], ['Venue', 1]]);
assert.equal(deck.cover.kind, 'event');
assert.equal(buildMoodboardPresentation(event, { ...input, auto: false }, makeId, now).pages.length, 1);
const two = setPresentationLayout(deck.pages[0], 2);
assert.deepEqual(two.unplaced.map(p => p.photoId), deck.pages[0].slots.slice(2).map(p => p.photoId));
assert.deepEqual(setPresentationLayout(two, 4).slots, deck.pages[0].slots);
assert.equal(placePresentationImage(two, 0, two.slots[1]).slots[1], two.slots[0], 'Moving an existing image preserves the old image');
const [firstPage, secondPage, lastPage] = deck.pages;
assert.deepEqual(reorderPresentationPages(deck.pages, firstPage.id, 2), [secondPage, lastPage, firstPage]);
assert.deepEqual(reorderPresentationPages(deck.pages, lastPage.id, 0), [lastPage, firstPage, secondPage]);
assert.strictEqual(reorderPresentationPages(deck.pages, firstPage.id, -1), deck.pages);
assert.strictEqual(reorderPresentationPages(deck.pages, lastPage.id, 3), deck.pages);
assert.strictEqual(reorderPresentationPages(deck.pages, 'cover', 1), deck.pages);
assert.strictEqual(reorderPresentationPages(deck.pages, firstPage.id, 0), deck.pages);

const saved = saveMoodboardPresentation(event, deck, false);
assert.throws(() => saveMoodboardPresentation({ ...event, tier: 'standard' }, deck, false), /Premium/);
assert.throws(() => saveMoodboardPresentation(saved, deck, true, 'older'), /another tab/);
assert.deepEqual(saveMoodboardPresentation(saved, { ...deck, title: 'New name' }, true, now).moodboardPresentations.map(d => d.title), ['New name']);

const context = { event, brand: { name: 'Amara & Co', logo: '' } };
const values = (deck, index, customEvent = event) => presentationScene(deck, { ...context, event: customEvent }, index).flatMap(entry => entry.kind === 'text' ? [entry.value] : []);
let previousWidth = Infinity;
for (const layout of [1, 2, 3, 4, 'notes']) {
  const page = { ...setPresentationLayout(deck.pages[0], layout), brief: 'Keep arrangements low' };
  const scene = presentationScene({ ...deck, pages: [page] }, context, 1);
  const photos = scene.filter(entry => entry.kind === 'image' && entry.slot !== undefined);
  assert.equal(photos.length, layout === 'notes' ? 1 : layout);
  assert(photos.every(entry => entry.radius > 0 && entry.h === photos[0].h));
  if (layout === 'notes') {
    const notes = scene.find(entry => entry.kind === 'text' && entry.value === page.brief);
    assert(notes.x > photos[0].x + photos[0].w);
  } else {
    assert(photos[0].w < previousWidth, 'The same content width is shared by more photos');
    assert.equal(photos.at(-1).x + photos.at(-1).w, 918);
    previousWidth = photos[0].w;
  }
}
assert(values(deck, 0).includes('Made with NXTEVNT'));
assert(!values(deck, 1).some(v => /Private comment|999999999|220,000/.test(v)));
assert(values({ ...deck, options: { ...deck.options, comments: true } }, 1).includes('Private comment'));
const blockedCover = { ...deck, cover: { kind: 'board', photoId: 'blocked' } };
assert(!presentationScene(blockedCover, context, 0).some(entry => entry.source === '/blocked.jpg'));
const mutedAfterSave = { ...event, sections: { moodboard: event.sections.moodboard.map(p => p.id === 'approved' ? { ...p, imageFeedback: 'not-this' } : p) } };
assert(!presentationScene(deck, { ...context, event: mutedAfterSave }, 1).some(entry => entry.source === '/approved.jpg'));
assert.equal(presentationCopy('Florals ₦2,000–₦2,500, candles 250 USD'), 'Florals, candles');
const quick = quickBoardScenes(context, 'reception', 'name');
assert.equal(quick.scenes.length, 3);
assert.equal(quick.scenes[1].find(e => e.kind === 'image').source, '/liked.jpg', 'Pinned photos remain first');

const file = { id: 'file', name: 'Reception.pptx', type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', folderId: moodboardPresentationsFolder.id, storageId: 'file-payload', createdAt: now, size: 250 };
assert.equal(eventFileFolders(addEventFileRecords(event, [file])).find(folder => folder.id === moodboardPresentationsFolder.id).files[0].name, file.name);

const demo = withReviewPresentation({ ...event, id: 'business-demo:event-traditional' });
assert.deepEqual(demo.moodboardPresentations[0].pages.map(page => page.layout), [4, 'notes']);
assert.equal(withReviewPresentation({ ...demo, moodboardPresentations: [] }).moodboardPresentations.length, 0);
console.log('PASS: image eligibility, section layouts, page editing, private comments, Premium gating, Files and review content.');
