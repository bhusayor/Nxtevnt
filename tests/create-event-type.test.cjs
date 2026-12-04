// Isolated render/interaction fixtures. No browser storage, real credits or events.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), Module = require('node:module');
const root = path.resolve(__dirname, '..'), ts = require('typescript'), React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const load = Module._load, components = {}, states = [];
let cursor = 0, saved, spent = 0, navigated, balance = 1, spentCost = [], effects = [], importedBudget;
const draftStorage = new Map();
const budgetTemplate = { id: 'fit-fixture', name: 'Budget fit fixture', description: '', baselineGuests: 100, items: [
  { group: 'Catering', name: 'Small chops', pricedAs: 'per-guest', unitPrice: 6000 },
  { group: 'Venue', name: 'Tables', pricedAs: 'per-quantity', quantity: 10, unitPrice: 20000 },
] };
const stub = name => components[name] ||= Object.assign(() => null, { displayName: name });
Module._load = function(id, parent, main) {
  if (id === 'next/link' || id === 'next/image') return stub(id);
  if (id === 'next/navigation') return { useRouter: () => ({ push: url => { navigated = url; } }) };
  if (id === '@/components/ui/icons') return new Proxy({}, { get: (_, name) => ({ ...props }) => React.createElement('svg', { ...props, 'data-icon': String(name) }) });
  if (id === '@/lib/planner-credits') return { getCreditBalance: () => balance, useCreditBalance: () => balance, spendCreditForEvent: (_id, _name, count) => { spent++; spentCost.push(count); return { id: 'fixture-credit' }; }, refundCreditUse: () => assert.fail('Unexpected refund') };
  if (id === '@/lib/planner-events') return { useBrowserReady: () => true, eventCovers: [0, 1, 2, 3].map(n => ({ src: `cover-${n}` })), isCustomCover: src => src.startsWith('data:'), formatEventDate: date => date, createPlannerEvent: values => { saved = values; return { id: 'fixture-event' }; } };
  if (id === '@/lib/planner-clients') return { usePlannerClients: () => [] };
  if (id === '@/lib/planner-task-templates') return { useMilestoneTemplates: () => [] };
  if (id === '@/lib/planner-budget-templates') return { useBudgetTemplates: () => [budgetTemplate], getBudgetTemplates: () => [budgetTemplate] };
  if (id === '@/lib/planner-budget') return { currencies: [{ label: 'NGN', code: 'NGN' }], formatBudgetMoney: amount => `₦${amount}`, importBudgetData: (_, items) => { importedBudget = items; } };
  if (id.startsWith('@/components/') && !id.endsWith('/event-type-picker')) {
    return new Proxy({}, { get: (_, name) => name === '__esModule' ? true : stub(name) });
  }
  if (id.startsWith('@/')) id = path.join(root, 'src', id.slice(2));
  return load.call(this, id, parent, main);
};
for (const extension of ['.ts', '.tsx']) Module._extensions[extension] = (mod, file) => mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: 1, target: 9, jsx: 4, esModuleInterop: true } }).outputText, file);
const { EventTypePicker } = require('../src/components/planner/event-type-picker.tsx');
const { CreateEventForm } = require('../src/components/planner/create-event-form.tsx');
const walk = node => !node || typeof node !== 'object' ? [] : Array.isArray(node) ? node.flatMap(walk) : [node, ...walk(node.props?.children)];
for (const choice of ['', 'Wedding', 'Corporate', 'Party', 'Other event']) {
  let selected;
  const tree = EventTypePicker({ value: choice, onChange: value => { selected = value; } });
  const radios = walk(tree).filter(n => n.type === 'input');
  assert.equal(radios.length, 4);
  assert.equal(radios.filter(n => n.props.checked).length, choice ? 1 : 0);
  assert(radios.every(n => n.props.type === 'radio' && n.props.name === 'event-type' && n.props.required));
  radios[3].props.onChange(); assert.equal(selected, 'Other event');
  const html = renderToStaticMarkup(tree);
  for (const icon of ['Heart', 'BriefcaseBusiness', 'Music2', 'LayoutGrid']) assert(html.includes(`data-icon="${icon}"`));
  assert(html.includes('peer-focus-visible:outline-2')); assert(html.includes('grid-cols-2'));
}
const errorHtml = renderToStaticMarkup(EventTypePicker({ value: '', onChange() {}, error: 'Choose an event type.' }));
assert(errorHtml.includes('aria-invalid="true"')); assert(errorHtml.includes('id="event-type-error"'));
const originalUseState = React.useState, originalUseEffect = React.useEffect;
React.useState = initial => {
  const index = cursor++;
  if (!(index in states)) states[index] = typeof initial === 'function' ? initial() : initial;
  return [states[index], value => { states[index] = typeof value === 'function' ? value(states[index]) : value; }];
};
React.useEffect = callback => { effects.push(callback); };
global.window = { location: { search: '' }, setTimeout: callback => callback(), scrollTo() {}, sessionStorage: { getItem: key => draftStorage.get(key) ?? null, setItem: (key, value) => draftStorage.set(key, value), removeItem: key => draftStorage.delete(key) } };
global.document = { getElementById: () => ({ focus() {} }) };
const render = () => { cursor = 0; effects = []; return walk(CreateEventForm()); };
const field = id => render().find(n => n.props?.id === id);
const picker = () => render().find(n => n.type === EventTypePicker);
const submit = () => render().find(n => n.type === 'form').props.onSubmit({ preventDefault() {} });
try {
  assert(!field('event-otherType'));
  assert(!field('event-location')); assert(!field('event-guests'), 'Optional venue/guests stay out of essentials');
  assert(!render().some(n => n.type === components.Select && n.props.id === 'event-type'));
  picker().props.onChange('Other event');
  assert(field('event-otherType').props.required);
  submit(); assert.equal(field('event-otherType').props.error, 'Tell us what kind of event this is.');
  field('event-otherType').props.onChange({ target: { value: '  Product launch  ' } });
  assert(!field('event-otherType').props.error);
  assert(render().some(n => n.type === 'p' && n.props.children === 'Product launch'), 'Custom type updates live preview');
  picker().props.onChange('Wedding');
  assert(!field('event-otherType')); assert.equal(states[1].image, 'cover-1');
  picker().props.onChange('Corporate'); assert.equal(states[1].image, 'cover-2');
  picker().props.onChange('Party'); assert.equal(states[1].image, 'cover-3');
  states[1] = { ...states[1], image: 'data:custom-cover' };
  picker().props.onChange('Other event'); assert.equal(states[1].image, 'data:custom-cover');
  assert.equal(spent, 0); assert.equal(saved, undefined, 'Selection never creates an event');
  field('event-name').props.onChange({ target: { value: 'Fixture launch' } });
  field('event-city').props.onChange({ target: { value: 'Lagos' } });
  field('event-date').props.onChange('2099-12-31');
  render().find(n => n.type === components.Button && n.props.children === 'Advanced details').props.onClick(); assert.equal(states[0], 2); assert.equal(spent, 0);
  assert(field('event-location').props.optional); assert(field('event-guests').props.optional);
  field('event-location').props.onChange({ target: { value: 'Fixture hall' } });
  field('event-guests').props.onChange({ target: { value: '250' } });
  render().find(n => n.type === components.Button && n.props.children === 'Back').props.onClick();
  assert(!field('event-location')); assert(!field('event-guests'));
  render().find(n => n.type === components.Button && n.props.children === 'Advanced details').props.onClick();
  assert.equal(field('event-location').props.value, 'Fixture hall'); assert.equal(field('event-guests').props.value, '250', 'Advanced details survive step switching');
  submit(); assert.equal(saved.type, 'Product launch'); assert.equal(spent, 1); assert.equal(navigated, '/planner/events/fixture-event');
  assert.equal(saved.location, 'Fixture hall'); assert.equal(saved.guestCount, '250');
  assert.equal(saved.tier, 'standard'); assert.equal(spentCost[0], 1);
  states.length = 0; balance = 2; saved = undefined;
  field('event-name').props.onChange({ target: { value: 'Premium fixture' } });
  picker().props.onChange('Wedding');
  field('event-city').props.onChange({ target: { value: 'Lagos' } });
  field('event-date').props.onChange('2099-12-31');
  const premiumSwitch = render().find(n => n.props?.role === 'switch' && n.props['aria-label'] === 'Make a premium event');
  assert.equal(premiumSwitch.props['aria-checked'], false); premiumSwitch.props.onClick();
  assert.equal(render().find(n => n.props?.role === 'switch').props['aria-checked'], true);
  assert(render().some(n => n.type === components.Button && n.props.children === 'Create event · 2 credits'));
  balance = 1;
  const premiumForm = walk(render().find(n => n.type === 'form'));
  assert(premiumForm.some(n => n.type === components.CreditCost && n.props.required === 2 && n.props.balance === 1));
  assert(!premiumForm.some(n => n.type === components.Button && n.props.type === 'submit'));
  const buy = premiumForm.find(n => n.type === components.BuyCreditsButton);
  assert.equal(buy.props.returnTo, '/planner/create-event');
  buy.props.prepare();
  submit();
  assert.equal(spent, 1, 'Submitting an underfunded draft cannot deduct credits');
  assert.equal(field('event-name').props.value, 'Premium fixture', 'Changing the available balance keeps the form');
  render(); effects[0](); render(); effects[1]();
  assert.equal(JSON.parse(draftStorage.get('nxtevnt.planner.create-event-draft.v1')).values.tier, 'premium');
  states.length = 0; render(); effects[0]();
  assert.equal(field('event-name').props.value, 'Premium fixture', 'The form restores after visiting credits');
  assert.equal(render().find(n => n.props?.role === 'switch').props['aria-checked'], true);
  balance = 2; submit(); assert.equal(saved.tier, 'premium'); assert.equal(spentCost[1], 2); assert.equal(spent, 2);
  assert.equal(draftStorage.size, 0, 'Creating the event clears the saved form');

  render().find(n => n.type === components.Button && n.props.children === 'Advanced details').props.onClick();
  const advanced = () => render().find(n => n.type === components.CreateEventAdvanced);
  advanced().props.onUseBudgetSample(budgetTemplate.id, [{ ...budgetTemplate.items[0], unitPrice: 4500 }, budgetTemplate.items[1]]);
  assert.equal(advanced().props.estimatedBudget, 650000);
  assert(render().some(node => node.props?.label === 'Budget, fitted by Nimi' && node.props.value.includes('650000')));
  field('event-guests').props.onChange({ target: { value: '120' } });
  assert.equal(advanced().props.estimatedBudget, 740000);
  submit();
  assert.equal(saved.budget, '740000');
  assert.deepEqual(importedBudget.map(({ pricedAs, unitPrice, quantity, budgeted }) => ({ pricedAs, unitPrice, quantity, budgeted })), [
    { pricedAs: 'per-guest', unitPrice: 4500, quantity: 120, budgeted: 540000 },
    { pricedAs: 'per-quantity', unitPrice: 20000, quantity: 10, budgeted: 200000 },
  ]);
} finally { React.useState = originalUseState; React.useEffect = originalUseEffect; Module._load = load; }
console.log('PASS: four coloured icon cards, native radio selection, required custom Other, validation, live preview, cover preservation and isolated creation fixture.');
