// Render-only fixtures: no account changes, navigation, storage writes or purchases.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), Module = require('node:module');
const root = path.resolve(__dirname, '..'), ts = require(path.join(root, 'node_modules/typescript'));
const React = require(path.join(root, 'node_modules/react')), { renderToStaticMarkup } = require(path.join(root, 'node_modules/react-dom/server'));
const load = Module._load;
let balance = 0;
Module._load = function(id, parent, main) {
  if (id === 'next/link') return ({ children, ...props }) => React.createElement('a', props, children);
  if (id === 'next/navigation') return { usePathname: () => '/planner', useRouter: () => ({ push() { throw Error('Must not navigate during render'); } }) };
  if (id === '@/lib/planner-credits') return { useCreditBalance: () => balance, usePlannerProExpiry: () => null };
  if (id === '@/lib/planner-events') return { addGuestMilestoneToExistingEvents() { throw Error('Must not mutate events during render'); } };
  if (id === '@/components/nextevnt/brand-logo') return { BrandMark: () => null };
  if (id === '@/components/ui/icons') return new Proxy({}, { get: (_, icon) => ({ weight, ...props }) => React.createElement('svg', { ...props, 'data-icon': String(icon) }) });
  if (id.startsWith('@/')) id = path.join(root, 'src', id.slice(2));
  return load.call(this, id, parent, main);
};
for (const extension of ['.ts', '.tsx']) Module._extensions[extension] = (mod, file) => mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: 1, target: 9, jsx: 4, esModuleInterop: true } }).outputText, file);
const { PlannerShell } = require('../src/components/planner/planner-shell.tsx');
const { WorkspaceSwitcher } = require('../src/components/planner/workspace-switcher.tsx');
const { Button, buttonVariants } = require('../src/components/ui/button.tsx');
for (const [value, label] of [[0, '0.00'], [1, '1.00'], [10, '10.00'], [1234, '1,234.00']]) {
  balance = value;
  const html = renderToStaticMarkup(React.createElement(PlannerShell, null, React.createElement('p', null, 'Workspace content')));
  assert(html.includes('app-canvas min-h-screen'), 'Every workspace uses the shared gradient canvas');
  assert(html.includes('NXTEVNT home')); assert(!html.includes('Nxtevnt'));
  const header = html.match(/<header[^>]*>[\s\S]*?<\/header>/)[0];
  assert(header.includes(`View credits, ${label} available`)); assert(header.includes(`<span>${label}</span>`));
  assert(header.includes('data-workspace-header-pill')); assert(header.includes('rounded-full')); assert(header.includes('bg-white/75')); assert(header.includes('backdrop-blur-xl'));
  assert(header.includes('data-icon="Wallet"')); assert(!header.includes('data-icon="CreditCard"')); assert(header.includes('text-[var(--credit-gold)]'));
  assert(header.includes('Notifications')); assert(header.includes('Switch workspace, Planner')); assert(header.includes('view your profile'));
  assert(!/Beta|Leave feedback|Your feedback/.test(header)); assert(header.includes('h-16'), 'Preserve 64px sticky offsets');
  const creditLink = header.match(/<a[^>]*aria-label="View credits[^>]*>/)[0]; assert(!creditLink.includes('hidden'), 'Credits stay visible on mobile');
}
for (const role of ['planner', 'vendor', 'client']) {
  const html = renderToStaticMarkup(React.createElement(WorkspaceSwitcher, { role }));
  assert(html.includes(`Switch workspace, ${role[0].toUpperCase() + role.slice(1)}`)); assert(html.includes('sr-only sm:not-sr-only')); assert(html.includes('rounded-full'));
}
const primary = buttonVariants({ variant: 'primary' });
assert(primary.includes('bg-[image:var(--action-primary-gradient)]')); assert(primary.includes('hover:bg-[image:var(--action-primary-gradient-hover)]')); assert(primary.includes('active:bg-[image:var(--action-primary-gradient-active)]'));
for (const variant of ['outline', 'secondary', 'ghost', 'soft', 'destructive']) assert(!buttonVariants({ variant }).includes('gradient'));
for (const file of ['auth/reset-password-form.tsx', 'planner/credit-pack-picker.tsx', 'planner/event-date-time-fields.tsx', 'planner/note-composer.tsx', 'planner/questionnaire-builder.tsx']) {
  assert(fs.readFileSync(path.join(root, 'src/components', file), 'utf8').includes('bg-[image:var(--action-primary-gradient)]'), `${file} uses the shared primary gradient`);
}
assert(fs.readFileSync(path.join(root, 'src/components/planner/credits-page.tsx'), 'utf8').includes('buttonVariants()'), 'Credit checkout links use the shared primary button gradient');
assert(fs.readFileSync(path.join(root, 'src/components/planner/inquiry-detail-dialog.tsx'), 'utf8').includes('buttonVariants()'), 'Extracted inquiry contact action uses the shared primary button gradient');
const disabled = renderToStaticMarkup(React.createElement(Button, { disabled: true }, 'Save')); assert(disabled.includes('disabled=""'));
const loading = renderToStaticMarkup(React.createElement(Button, { loading: true }, 'Saving')); assert(loading.includes('aria-busy="true"')); assert(loading.includes('disabled=""'));
const tokens = fs.readFileSync(path.join(root, 'src/styles/tokens.css'), 'utf8');
const luminance = hex => hex.slice(1).match(/../g).map(part => parseInt(part, 16) / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4).reduce((sum, value, i) => sum + value * [.2126, .7152, .0722][i], 0);
for (const color of [tokens.match(/--credit-gold: (#[0-9a-f]+);/)[1], ...tokens.match(/--action-primary-gradient: ([^;]+);/)[1].match(/#[0-9a-f]{6}/g)]) assert(1.05 / (luminance(color) + .05) >= 4.5, `${color} must maintain readable white/gold contrast`);
const canvas = tokens.match(/--canvas-gradient:([\s\S]*?);/)[1];
assert.equal((canvas.match(/radial-gradient/g) || []).length, 3);
const secondaryText = tokens.match(/--text-secondary: (#[0-9a-f]+);/)[1];
for (const color of canvas.match(/#[0-9a-f]{6}/g)) {
  assert((luminance(color) + .05) / (luminance(secondaryText) + .05) >= 4.5, 'Canvas keeps body text readable');
  assert(luminance(color) >= .86, 'Canvas colours remain soft and close to white');
}
const css = fs.readFileSync(path.join(root, 'src/app/globals.css'), 'utf8');
assert(css.includes('body, .app-canvas')); assert(css.includes('background-image: var(--canvas-gradient)'));
assert(css.includes('background-size: 100% 100%'), 'Gradient covers the full document, not just the first viewport');
assert(!/background-size:[^;]*(?:vh|rem|px)/.test(css), 'No fixed-height cutoff on long pages');
assert(!css.includes('background-attachment: fixed'), 'No fixed-background scroll penalty on mobile');
const profileEditor = fs.readFileSync(path.join(root, 'src/components/planner/profile/profile-editor.tsx'), 'utf8');
assert(profileEditor.includes('Public profile link')); assert(profileEditor.includes('navigator.share')); assert(profileEditor.includes('Share')); assert(profileEditor.includes('navigator.clipboard.writeText')); assert(!profileEditor.includes('Copy preview link'));
assert(profileEditor.includes('window.location.origin}/planners/${encodeURIComponent(storedProfile.slug)}'), 'Copy destination remains unchanged');
function checkBranding(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) checkBranding(file);
    else if (/\.(tsx?|css)$/.test(entry.name)) assert(!/Nxtevnt|Nextevnt|NextEvnt/.test(fs.readFileSync(file, 'utf8')), `${file} uses uppercase branding`);
  }
}
checkBranding(path.join(root, 'src'));
console.log('PASS: two-decimal credits; gold wallet; glass pill; mobile visibility and accessible roles; no Beta/feedback; stable sticky offsets; shared green gradient states and text contrast. Render fixtures only.');
