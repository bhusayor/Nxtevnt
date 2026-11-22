// Synthetic browser fixtures only. Never uses the user's browser, money or connected accounts.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), Module = require('node:module'), ts = require('typescript');
const root = path.resolve(__dirname, '..'), original = Module._load, memory = new Map(), session = new Map();
let failKey = '', writes = 0;
for (const ext of ['.ts', '.tsx']) Module._extensions[ext] = (mod, file) => mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: 1, target: 9, jsx: 4, esModuleInterop: true } }).outputText, file);
Module._load = function(id, parent, main) { if (id.startsWith('@/')) id = path.join(root, 'src', id.slice(2)); return original.call(this, id, parent, main); };
global.window = { localStorage: { getItem: key => memory.get(key) ?? null, setItem(key, value) { if (key === failKey) throw Error('Storage full'); writes++; memory.set(key, value); }, removeItem: key => memory.delete(key) }, sessionStorage: { getItem: key => session.get(key) ?? null }, dispatchEvent() {} };
const { buildBusinessDemoContent, businessDemoPrefix } = require('../src/lib/business-demo-content.ts');
const { seedBusinessDemoContent, businessDemoMarker } = require('../src/lib/seed-business-demo.ts');
const { plannerRevenue } = require('../src/lib/planner-earnings.ts'), { invoicePaid } = require('../src/lib/planner-invoices.ts'), { plannerVendors } = require('../src/lib/planner-vendors.ts');
const { samplePlannerProfile } = require('../src/lib/planner-profile-types.ts');
const today = '2026-11-19', content = buildBusinessDemoContent(today), data = plannerRevenue(content.events, '2026');
assert.equal(data.totals.NGN.paid, 4350000); assert.equal(data.totals.NGN.outstanding, 2900000);
const invoices = content.events.flatMap(event => (event.plannerInvoices || []).map(invoice => ({ event, invoice })));
assert.equal(invoices.filter(row => row.invoice.sharedToken).length, 6); assert.equal(invoices.filter(row => !row.invoice.sharedToken).length, 2);
assert.equal(invoices.filter(row => row.invoice.sharedToken).reduce((sum, row) => sum + row.invoice.amount - invoicePaid(row.event, row.invoice), 0), 1900000);
assert.equal(content.events.filter(event => event.stage !== 'prospect' && event.date >= today).length, 3);
const vendorRows = plannerVendors(content.business.vendors, content.business.vendorReviews, content.items, content.groups, content.events, today);
assert.equal(vendorRows.length, 10); assert.equal(vendorRows.filter(vendor => vendor.eventIds.length).length, 7); assert(vendorRows.every(vendor => vendor.rating));
assert.equal(content.members.length, 5); assert.equal(content.business.checkIns.filter(row => row.month === '2026-11').length, 3);
assert(content.business.checkIns.every(row => !row.sharedWith), 'All sample performance notes begin private');
assert.equal(content.profileReviews.reduce((sum, row) => sum + row.rating, 0), 14); assert.equal(content.profileReviews.length, 3);
assert(content.inquiries.every(row => row.email.endsWith('.example'))); assert(content.business.vendors.every(vendor => !vendor.phone && vendor.email.endsWith('.example')));
assert(content.accounts.every(account => account.verification === 'pending'), 'Samples never pretend a bank ownership check passed');
for (const day of ['2026-01-01', '2026-02-28', '2028-02-29', '2026-12-31']) {
 const sample = buildBusinessDemoContent(day); assert.equal(plannerRevenue(sample.events, day.slice(0, 4)).totals.NGN.paid, 4350000);
 assert(sample.events.flatMap(event => event.prospect.feePayments).every(payment => payment.date <= day), 'No sample received payment is dated in the future');
 assert(sample.events.flatMap(event => event.prospect.feePayments).every(payment => new Date(`${payment.date}T00:00:00Z`).toISOString().slice(0, 10) === payment.date));
}
assert.throws(() => buildBusinessDemoContent('2026-02-30'), /valid/);
const keys = { events: 'nxtevnt.planner.events.v1', clients: 'nxtevnt.planner.clients.v1', team: 'nxtevnt.planner.team.v1', budget: 'nxtevnt.planner.budget.v1', business: 'nxtevnt.planner.business-workspace.v1', profile: 'nxtevnt.planner.profile.v1' };
function read(key) { return JSON.parse(memory.get(key)); }
const existingEvent = { ...content.events[0], id: 'real-event', name: 'Keep my real event', plannerInvoices: [], prospect: undefined };
const realClient = { id: 'real-client', name: 'Adaeze Okonkwo', email: 'private@example.test', createdAt: today };
const realMember = { id: 'real-staff', name: 'Tunde Bakare', createdAt: today };
const realVendor = { ...content.business.vendors[0], id: 'real-vendor', phone: 'PRIVATE CONTACT' };
const realProfile = { ...samplePlannerProfile, brand: 'Existing brand', accounts: [{ id: 'real-account', bank: 'Existing bank', name: 'Existing owner', number: '1234567890', currency: 'NGN', verification: 'verified', isDefault: true }], reviews: [{ id: 'real-review', author: 'Existing client', rating: 5, body: 'Keep my review', createdAt: today }] };
function reset() {
 memory.clear(); session.clear(); writes = 0;
 memory.set(keys.events, JSON.stringify([existingEvent])); memory.set(keys.clients, JSON.stringify([realClient])); memory.set(keys.team, JSON.stringify([realMember]));
 memory.set(keys.budget, JSON.stringify({ groups: [], items: [], deletedLegacyIds: ['keep-deleted'], currencyHistory: [{ id: 'keep-history' }] }));
 memory.set(keys.business, JSON.stringify({ vendors: [realVendor], vendorReviews: [], staff: { 'real-staff': { role: 'Coordinator', salary: 500, currency: 'NGN', email: '', permissions: [] } }, checkIns: [], reviewRequests: [], lessons: ['tasks'] }));
 memory.set(keys.profile, JSON.stringify(realProfile)); memory.set('nxtevnt.planner.credits.v2', '17'); session.set('nxtevnt-signup-name', 'Ada Nwosu');
}
reset(); const originalSnapshot = new Map(memory); assert(seedBusinessDemoContent(today));
assert.deepEqual(read(keys.events).find(event => event.id === 'real-event'), JSON.parse(JSON.stringify(existingEvent))); assert.deepEqual(read(keys.clients).find(client => client.id === 'real-client'), realClient);
assert.deepEqual(read(keys.team).find(member => member.id === 'real-staff'), realMember); assert.deepEqual(read(keys.business).vendors.find(vendor => vendor.id === 'real-vendor'), realVendor);
assert.equal(read(keys.profile).brand, realProfile.brand); assert.deepEqual(read(keys.profile).reviews[0], realProfile.reviews[0]); assert.deepEqual(read(keys.profile).accounts[0], realProfile.accounts[0]);
assert(read(keys.profile).accounts.filter(account => account.id.startsWith(businessDemoPrefix) && account.currency === 'NGN').every(account => !account.isDefault));
assert(read(keys.profile).accounts.find(account => account.currency === 'USD').isDefault); assert.equal(read(keys.profile).accounts[1].name, 'EXISTING BRAND · DEMO');
assert.deepEqual(read(keys.budget).deletedLegacyIds, ['keep-deleted']); assert.deepEqual(read(keys.budget).currencyHistory, [{ id: 'keep-history' }]);
assert.equal(memory.get('nxtevnt.planner.credits.v2'), '17'); assert.equal(memory.get(businessDemoMarker), 'done');
assert.equal(read(keys.clients).find(client => client.id === `${businessDemoPrefix}client-adaeze`).name, 'Adaeze Okonkwo · Sample');
assert.equal(read(keys.events).find(event => event.id === `${businessDemoPrefix}event-traditional`).clientName, 'Adaeze Okonkwo · Sample');
assert.equal(read(keys.team).find(member => member.id === `${businessDemoPrefix}staff-ada`).name, 'Ada Nwosu · Sample', 'Sample staff never disappear behind the owner’s matching name');
assert.equal(read(keys.business).vendors.find(vendor => vendor.id === `${businessDemoPrefix}vendor-eden`).name, 'Eden Bloom Styling · Sample');
assert.equal(read(keys.budget).items[0].vendor, 'Eden Bloom Styling · Sample'); assert(read(keys.business).lessons.includes('tasks'));
const firstWrites = writes; assert.equal(seedBusinessDemoContent(today), false); assert.equal(writes, firstWrites, 'Repeated visits never duplicate or rewrite the content');
const changedEvents = read(keys.events); changedEvents.splice(changedEvents.findIndex(event => event.id === `${businessDemoPrefix}event-birthday`), 1); memory.set(keys.events, JSON.stringify(changedEvents));
assert.equal(seedBusinessDemoContent(today), false); assert(!read(keys.events).some(event => event.id === `${businessDemoPrefix}event-birthday`), 'Deleted samples stay deleted');
reset(); const beforeFailure = new Map(memory); failKey = keys.business; assert.throws(() => seedBusinessDemoContent(today), /Storage full/); failKey = '';
assert.deepEqual([...memory], [...beforeFailure], 'A failed seed restores every already-written original store'); assert(!memory.has(businessDemoMarker)); assert(seedBusinessDemoContent(today), 'The population can retry after a failed write');
reset(); memory.set(keys.clients, '{broken'); const invalidBefore = new Map(memory); assert.throws(() => seedBusinessDemoContent(today)); assert.deepEqual([...memory], [...invalidBefore], 'Malformed existing content is never replaced');
reset(); session.set('nxtevnt.planner.staff-id', 'real-staff'); assert.equal(seedBusinessDemoContent(today), false); assert.deepEqual([...memory], [...originalSnapshot], 'Staff views cannot populate owner-only business data');
Module._load = original; console.log('PASS: coherent business sample content, exact invoice/fee totals, linked vendors and staff, safe date boundaries, additive persistence, existing-data/default preservation, idempotency, collision handling, no credit usage, rollback and staff restrictions.');
