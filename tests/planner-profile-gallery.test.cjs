const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const test = require('node:test');
const ts = require('typescript');

Module._extensions['.ts'] = (mod, file) => mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, file);
const { profileGallery, publicPortfolio, removePortfolioPhoto, samplePlannerProfile } = require('../src/lib/planner-profile-types.ts');

const photo = id => ({ id, src: `/photos/${id}.jpg`, title: id });
const event = (id, ...ids) => ({ id, title: id, description: '', cover: photo(ids[0]).src, photos: ids.map(photo) });
const portfolioFolders = [event('wedding', 'a', 'b', 'c', 'd', 'e'), event('party', 'f', 'g')];

test('gallery order preserves event membership and applies the plan limit', () => {
  const profile = { ...samplePlannerProfile, portfolioFolders, galleryOrder: ['party/f', 'wedding/c', 'missing/photo'] };
  assert.deepEqual(profileGallery(profile).map(entry => entry.key), ['party/f', 'wedding/c', 'wedding/a', 'wedding/b', 'wedding/d']);
  assert.deepEqual(publicPortfolio(profile).map(folder => folder.photos.length), [4, 1]);
  assert.deepEqual(profileGallery({ ...profile, pro: true }).map(entry => entry.key), ['party/f', 'wedding/c', 'wedding/a', 'wedding/b', 'wedding/d', 'wedding/e', 'party/g']);
  assert.deepEqual(profileGallery({ ...profile, galleryOrder: undefined }).map(entry => entry.key), ['wedding/a', 'wedding/b', 'wedding/c', 'wedding/d', 'party/f']);
});

test('removing a photo updates the event cover and supports older cover-only records', () => {
  const wedding = removePortfolioPhoto(portfolioFolders[0], 'a');
  assert.equal(wedding.cover, photo('b').src);
  assert.deepEqual(wedding.photos.map(entry => entry.id), ['b', 'c', 'd', 'e']);
  const legacy = { ...event('legacy', 'picture'), photos: [] };
  assert.equal(removePortfolioPhoto(legacy, 'cover:legacy').cover, '');
});
