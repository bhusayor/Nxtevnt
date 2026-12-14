// Memory-only guest fixtures. No user records, provider calls or browser storage.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), Module = require('node:module');
const React = require('react'), ts = require('typescript'), root = path.resolve(__dirname, '..'), originalLoad = Module._load;
const state = new Map(), stubs = {}; let active, cursor = 0, currentEvent, failSave = false, composed;
const stub = name => stubs[name] ||= Object.assign(() => null, { displayName: name });
for (const ext of ['.ts', '.tsx']) Module._extensions[ext] = (mod, file) => mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: 1, target: 9, jsx: 4, esModuleInterop: true } }).outputText, file);
Module._load = function(id, parent, main) {
  if (id.startsWith('@/components/ui/') || id === '@radix-ui/react-dialog') return new Proxy({}, { get: (_, name) => name === '__esModule' ? true : stub(`${id}.${name}`) });
  if (id === 'next/image') return stub('Image');
  if (['event-tier-chip', 'guest-client-access-card', 'event-seating-panel', 'event-checkin-panel'].some(name => id.endsWith('/' + name))) return new Proxy({}, { get: (_, name) => name === '__esModule' ? true : stub(name) });
  if (id === '@/lib/planner-events') return { formatEventDate: value => value, getPlannerEventById: () => currentEvent, usePlannerEvents: () => currentEvent ? [currentEvent] : [], updatePlannerEvent: (id, recipe) => { if (failSave) throw Error('Storage full'); currentEvent = recipe(currentEvent); } };
  if (id.startsWith('@/')) id = path.join(root, 'src', id.slice(2));
  return originalLoad.call(this, id, parent, main);
};
const originalHooks = Object.fromEntries(['useState', 'useRef', 'useEffect', 'useId', 'useMemo', 'useSyncExternalStore'].map(key => [key, React[key]]));
React.useState = initial => { const owner = active, i = cursor++; if (!(i in owner)) owner[i] = typeof initial === 'function' ? initial() : initial; return [owner[i], value => { owner[i] = typeof value === 'function' ? value(owner[i]) : value; }]; };
React.useRef = initial => { const i = cursor++; return active[i] ||= { current: initial }; };
React.useEffect = () => {}; React.useMemo = fn => fn(); React.useSyncExternalStore = (_, snapshot) => snapshot(); React.useId = () => 'test-' + cursor++;
const local = new Map(), session = new Map();
const mockStorage = values => ({ getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) });
const walletKey = 'nxtevnt.planner.credit-wallet.v1';
global.window = { localStorage: mockStorage(local), sessionStorage: mockStorage(session), dispatchEvent() {}, location: { origin: 'https://example.test' }, setTimeout, clearTimeout, setInterval, clearInterval };
const walk = node => !node || typeof node !== 'object' ? [] : Array.isArray(node) ? node.flatMap(walk) : [node, ...walk(node.props?.children)];
const text = node => node == null || typeof node === 'boolean' ? '' : ['string', 'number'].includes(typeof node) ? String(node) : Array.isArray(node) ? node.map(text).join(' ') : text(node.props?.children);
const render = (component, props) => { if (!state.has(component)) state.set(component, []); active = state.get(component); cursor = 0; return walk(component(props)); };
const button = (nodes, label) => { const found = nodes.find(node => (node.type === 'button' || node.type === stubs['@/components/ui/button.Button']) && (node.props['aria-label'] === label || text(node).trim().replace(/\(\s+/g, "(").replace(/\s+\)/g, ")") === label)); assert(found, `Missing button ${label}`); return found; };
const submit = nodes => nodes.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} });
const { emptyGuestWorkspace, guestWorkspaceData, guestAccessCapabilities, guestAge, withGuestAge, guestGroupMembers, linkGuestGroup, guestGatePin } = require('../src/lib/event-guests.ts');
const { guestCollectForms, collectFormData, createCollectForm, updateCollectForm, renameCollectForm, collectBranding } = require('../src/lib/guest-collect-forms.ts');
const { guestScheduledInstant, saveGuestSchedule, processGuestSchedules } = require('../src/lib/guest-message-scheduling.ts');
const { animatedInvitation, guestDeliveryBody, guestMessageDelivery, readAnimatedInvitation } = require('../src/lib/guest-invitations.ts');
const { GuestList } = require('../src/components/planner/event-guests-workspace.tsx');
const { EventCheckinPanel } = require('../src/components/planner/event-checkin-panel.tsx');
const { EventGuestMessagesPanel } = require('../src/components/planner/event-guest-messages-panel.tsx');
const { GuestPublicForm } = require('../src/components/planner/guest-public-form.tsx');
const { EventFormShareDialog } = require('../src/components/planner/event-form-share-dialog.tsx');
const { CollectFormsWorkspace } = require('../src/components/planner/collect-forms-workspace.tsx');
const person = (id, overrides = {}) => ({ id, name: id, email: '', phone: '', group: '', tags: [], rsvp: 'pending', adults: 1, children: 0, dietary: '', ...overrides });
let data = { ...emptyGuestWorkspace(), sampleSeeded: true, guests: [person('Ada', { email: 'ada@example.test', phone: '+2348000000000' }), person('Tobi', { phone: '+2348111111111' })] };
const original = JSON.stringify(data);
const group = linkGuestGroup(data.guests, 'Friends', 'group-1');
assert.deepEqual(group.map(g => g.groupId), ['group-1', 'group-1']); assert.equal(JSON.stringify(data), original);
const other = linkGuestGroup([person('Other')], 'Friends', 'group-2');
assert.deepEqual(guestGroupMembers([...group, ...other], group[0]).map(g => g.name), ['Ada', 'Tobi'], 'Same group name cannot merge unrelated stable groups');
assert.equal(guestGroupMembers([person('a', {group:'Family'}), person('b', {group:'family'})], person('a', {group:'Family'})).length, 2, 'Legacy labels still work');
const child = withGuestAge(person('Child'), 'child'); assert.equal(child.adults, 0); assert.equal(child.children, 1); assert.equal(guestAge(child), 'child');
const aggregate = withGuestAge(person('Legacy', { adults: 2, children: 3 }), 'child'); assert.equal(aggregate.adults + aggregate.children, 5, 'Existing aggregate headcounts are preserved');
assert.equal(withGuestAge(aggregate, 'adult').adults, 2);
assert.throws(() => linkGuestGroup([], 'Empty'), /at least one/);
const forms = createCollectForm(data, true, 'Evening guests', 'evening');
assert.throws(() => createCollectForm(data, false, 'More', 'extra'), /Premium/);
assert.equal(guestCollectForms(forms).length, 2); assert.equal(guestCollectForms(data).length, 1);
const scoped = updateCollectForm(forms, 'evening', current => ({ ...current, collector: { ...current.collector, hostLine: 'Evening only', branding: { logo: 'data:image/png;base64,test', color: '#a12456', matchWebsite: false } }, collectorResponses: [{ id:'answer', name:'Respondent', status:'new' }], questions: [{ id:'custom', label:'Evening question', required:false, type:'Short answer' }] }));
assert.equal(collectFormData(scoped, 'default').collector.hostLine, data.collector.hostLine);
assert.equal(collectFormData(scoped, 'default').collectorResponses.length, 0);
assert.equal(collectFormData(scoped, 'evening').collectorResponses[0].formId, 'evening');
assert.equal(collectBranding(collectFormData(scoped, 'evening').collector).color, '#a12456');
assert.equal(collectBranding({branding:{logo:'data:image/svg+xml;test', color:'bad', matchWebsite:false}}).logo, '');
assert.throws(() => renameCollectForm(scoped, 'evening', 'guest DETAILS'), /unique/);
assert.equal(collectFormData(renameCollectForm(scoped, 'evening', 'Reception'), 'evening').questions[0].id, 'custom');
const now = Date.parse('2030-01-01T00:00:00Z');
assert.equal(guestScheduledInstant('2030-01-02T10:00', 'Africa/Lagos', now), '2030-01-02T09:00:00.000Z');
assert.equal(guestScheduledInstant('2030-01-02T10:00', 'America/New_York', now), '2030-01-02T15:00:00.000Z');
assert.throws(() => guestScheduledInstant('2030-03-10T02:30', 'America/New_York', now), /does not exist/);
assert.throws(() => guestScheduledInstant('2029-12-31T10:00', 'Africa/Lagos', now), /future/);
const scheduled = { id:'schedule', kind:'Invitation', subject:'Join us', body:'Welcome', channels:['Email','WhatsApp','SMS'], recipientIds:['Ada','Tobi','deleted'], replyTo:'planner@example.test', scheduledFor:'2030-01-02T09:00:00.000Z', timeZone:'Africa/Lagos', createdAt:'2030-01-01T00:00:00Z', status:'scheduled' };
const waiting = saveGuestSchedule(data, scheduled, now);
assert.equal(waiting.messageRuns.length, 0); assert.equal(waiting.guests[0].invitedAt, undefined);
assert.deepEqual(waiting.scheduledMessages[0].recipientIds, ['Ada', 'Tobi']);
assert.equal(processGuestSchedules(waiting, 'https://example.test', 'e', '2030-01-02T08:00:00Z', () => false), waiting);
const chargeLog = [];
const charge = cost => { chargeLog.push(cost); return true; };
const done = processGuestSchedules(waiting, 'https://example.test', 'e', '2030-01-02T09:00:01Z', charge);
assert.deepEqual(chargeLog, [.04]);
assert.equal(done.messageRuns.length, 1); assert.equal(done.messageRuns[0].recipients.length, 5); assert(done.messageRuns[0].recipients.every(r => r.status === 'pending'));
assert(done.guests.every(g => g.invitedAt)); assert.equal(processGuestSchedules(done, 'https://example.test', 'e', '2030-01-03T09:00:01Z', charge).messageRuns.length, 1);
assert.deepEqual(chargeLog, [.04], 'A processed schedule is not charged again');
const unfunded = processGuestSchedules(waiting, '', 'e', '2030-01-03T09:00:01Z', () => false);
assert.equal(unfunded.scheduledMessages[0].status, 'failed');
assert.equal(unfunded.scheduledMessages[0].creditsNeeded, .04);
assert.equal(unfunded.messageRuns.length, 0, 'Insufficient credits stop the whole send');
assert(unfunded.guests.every(guest => !guest.invitedAt));
const free = saveGuestSchedule(data, { ...scheduled, channels: ['Email'] }, now);
assert.equal(processGuestSchedules(free, '', 'e', '2030-01-03T09:00:01Z', () => { assert.fail('Free sends should not check credits'); }).messageRuns.length, 1);
const cancelled = { ...waiting, scheduledMessages: [{...scheduled, status:'cancelled'}] };
assert.equal(processGuestSchedules(cancelled, '', 'e', '2030-01-03T09:00:01Z', charge).messageRuns.length, 0);
assert.throws(() => saveGuestSchedule({ ...data, clientAccessLevel:2 }, scheduled, now), /access/);
assert.equal(processGuestSchedules({...waiting,clientAccessLevel:2}, '', 'e','2030-01-03T09:00:01Z', charge).messageRuns.length,0);
assert.equal(processGuestSchedules({...waiting, guests:[]}, '', 'e','2030-01-03T09:00:01Z', charge).scheduledMessages[0].status, 'failed');
const pins = processGuestSchedules(saveGuestSchedule(data, {...scheduled,id:'codes',kind:'Gate codes'},now), '', 'e','2030-01-03T09:00:01Z', charge);
assert(pins.messageRuns[0].recipients.every(r => r.body.includes(guestGatePin(r.id)))); assert(pins.guests.every(g => g.gateCodeSentAt));
assert.equal(pins.guests[0].invitedAt, undefined, 'Gate codes do not change invitation state');
const fixture = { id:'e', name:'Celebration', date:'2030-05-20', city:'Lagos', timeZone:'Africa/Lagos', tier:'standard' };
const invitationEvent = { ...fixture, name: 'Ada & Tobi', location: 'The Garden', eventTypeCategory: 'party', guestWebsiteDesign: 'golden', guestWebsiteUrl: 'https://wedding.example.test/details' };
assert.equal(animatedInvitation(invitationEvent, 'Invitation', { animation: 'theme' }).motion, 'lights');
assert.equal(animatedInvitation({ ...invitationEvent, guestWebsiteDesign: 'classic' }, 'Invitation', { animation: 'theme' }).motion, 'reveal');
const emailDelivery = guestMessageDelivery({ kind: 'Invitation', body: '<b>Details</b>', animation: 'theme', includeWebsiteLink: false }, 'https://example.test', 'e', ['Email', 'SMS'], invitationEvent);
assert.match(emailDelivery.animatedDelivery.emailHtml, /href="https:\/\/example\.test\/guest\/invitation#[^"]+"[^>]+>Play invitation<\/a>/);
assert(emailDelivery.animatedDelivery.emailHtml.includes('&lt;b&gt;Details&lt;/b&gt;'));
assert(!emailDelivery.animatedDelivery.emailHtml.includes(invitationEvent.guestWebsiteUrl));
assert.equal(guestMessageDelivery({ kind: 'Invitation', body: 'Message', animation: 'theme' }, 'https://example.test', 'e', ['WhatsApp'], invitationEvent).animatedDelivery.emailHtml, undefined);
const animatedSchedule = { ...scheduled, appearance: 'custom', animation: 'sweep', includeWebsiteLink: false };
const sentInvitation = processGuestSchedules(saveGuestSchedule(data, animatedSchedule, now), 'https://example.test', 'e', '2030-01-02T09:00:01Z', charge, invitationEvent).messageRuns[0];
assert.match(sentInvitation.animatedDelivery.emailHtml, /Play invitation<\/a>/);
assert(sentInvitation.body.includes('/guest/e/rsvp'));
assert(!sentInvitation.body.includes(invitationEvent.guestWebsiteUrl));
assert.deepEqual(readAnimatedInvitation(new URL(sentInvitation.body.split('Play invitation: ')[1]).hash), {
  kind: 'Invitation', title: 'Ada & Tobi', date: '2030-05-20', venue: 'The Garden', appearance: 'custom', motion: 'sweep',
});
const saveTheDateBody = guestDeliveryBody({ kind: 'Save the date', body: 'Save the date', animation: 'theme' }, 'https://example.test', 'e', invitationEvent);
assert(saveTheDateBody.includes(invitationEvent.guestWebsiteUrl));
assert(saveTheDateBody.includes('Play invitation: '));
assert(!saveTheDateBody.includes('/guest/e/rsvp'));
const reminderBody = guestDeliveryBody({ kind: 'Reminder', body: 'Reminder', animation: 'theme' }, 'https://example.test', 'e', invitationEvent);
assert(reminderBody.includes('/guest/e/rsvp'));
assert(!reminderBody.includes(invitationEvent.guestWebsiteUrl));
assert(!reminderBody.includes('Play invitation: '));
const save = recipe => { if (failSave) return false; try { data = recipe(data); return true; } catch { return false; } };
const guestProps = () => ({ event:fixture, data, save, notice() {}, access:guestAccessCapabilities(3), onCompose:(kind,ids) => { composed={kind,ids}; } });
const draw = () => render(GuestList, guestProps());
let nodes = draw();
nodes.find(n => n.props?.['aria-label'] === 'Quick add name').props.onChange({target:{value:'Name only'}});
submit(walk(draw().find(n => n.props?.['aria-label'] === 'Quick add guest')));
assert.equal(data.guests.at(-1).name, 'Name only'); assert.equal(data.guests.at(-1).email, ''); assert.equal(data.guests.at(-1).adults, 1);
button(draw(), 'Name only').props.onClick();
let edit = draw().find(n => n.type?.name === 'GuestDialog' && n.props.open && n.props.title === 'Edit guest');
let entry = walk(edit).find(n => n.type?.name === 'GuestEntryFields'); entry.props.onChange({...entry.props.value, ageGroup:'child'});
edit = draw().find(n => n.type?.name === 'GuestDialog' && n.props.open && n.props.title === 'Edit guest'); submit(walk(edit));
assert.equal(data.guests.at(-1).children, 1, 'Name-only quick guest can become a child without adding contact details');
// Group entry stages all members before committing, and each can be Adult/Child.
button(draw(),'Add a group').props.onClick();
function groupDialog() { return draw().find(n => n.type?.name === 'GuestDialog' && n.props.title === 'Add a group'); }
for (const [name, ageGroup] of [['Parent','adult'], ['Young guest','child']]) {
  entry = walk(groupDialog()).find(n => n.type?.name === 'GuestEntryFields'); entry.props.onChange({...entry.props.value, name, ageGroup}); submit(walk(groupDialog()));
}
assert(!data.guests.some(g => g.name === 'Parent'));
button(walk(groupDialog()),'Save group').props.onClick();
const parent = data.guests.find(g => g.name === 'Parent'), young = data.guests.find(g => g.name === 'Young guest');
assert(parent.groupId && parent.groupId === young.groupId); assert.equal(young.children,1);
button(draw(),'Parent').props.onClick();
edit = draw().find(n => n.type?.name === 'GuestDialog' && n.props.open && n.props.title === 'Edit guest');
assert(text(edit).includes('Young guest')); button(walk(edit),'Message everyone in group (2)').props.onClick();
assert.deepEqual(composed,{kind:'general', ids:[parent.id,young.id]});
assert(draw().find(n => n.type === 'th' && text(n) === 'Actions').props.className.includes('sticky right-0'));
assert(button(draw(),'Delete Parent').props.className.includes('text-error'));
failSave=true; nodes=draw(); nodes.find(n=>n.props?.['aria-label']==='Quick add name').props.onChange({target:{value:'Keep draft'}}); submit(walk(draw().find(n=>n.props?.['aria-label']==='Quick add guest')));
assert.equal(draw().find(n=>n.props?.['aria-label']==='Quick add name').props.value,'Keep draft'); failSave=false;
// RSVP sharing preserves the useful tools and points public submissions to Collect.
nodes=render(EventFormShareDialog,{event:fixture,kind:'rsvp',open:true,onOpenChange(){},onCollect(){}});
assert(!text(nodes).includes('Open public form')); assert(text(nodes).includes('Use Collect')); button(nodes,'Copy WhatsApp message'); assert(text(nodes).includes('Send to myself')); assert(nodes.some(n=>n.props?.value?.includes('/guest/e/rsvp')));
nodes=render(EventFormShareDialog,{event:fixture,kind:'collect',formId:'evening',open:true,onOpenChange(){}});
assert(nodes.some(n=>n.props?.value?.includes('?form=evening')));
// Additional public forms use their own responses and styling.
currentEvent={...fixture,guestWorkspace:scoped};
const publicProps={id:'e',kind:'collect',formId:'evening'};
nodes=render(GuestPublicForm,publicProps); assert(text(nodes).includes('Evening question')); assert(!text(nodes).includes('Your name'));
assert(nodes.some(n=>n.type==='header' && n.props.style.borderTop.includes('#a12456')));
// Public submissions land on the selected form, without changing another form's responses.
state.delete(GuestPublicForm);
currentEvent={...fixture, guestWorkspace:updateCollectForm(scoped,'evening', value=>({...value,questions:data.questions,collector:{...value.collector,sections:data.collector.sections}}))};
const eveningPublic=()=>render(GuestPublicForm,{id:'e',kind:'collect',formId:'evening'});
for(const q of currentEvent.guestWorkspace.collectForms.find(f=>f.id==='evening').questions) {
 const label=eveningPublic().find(n=>n.type==='label' && text(n).includes(q.label)); const field=walk(label).find(n=>['input','select','textarea'].includes(n.type));
 field.props.onChange({target:{value:/name/i.test(q.label)?'Evening respondent':/phone/i.test(q.label)?'+2348222222222':'evening@example.test'}});
}
submit(eveningPublic()); assert.equal(collectFormData(currentEvent.guestWorkspace,'evening').collectorResponses.length,2); assert.equal(collectFormData(currentEvent.guestWorkspace,'default').collectorResponses.length,0);
assert(text(eveningPublic()).includes('Thank you for responding'));
// Even a legacy "allowSelfAdded" flag cannot admit an unknown RSVP guest.
state.delete(GuestPublicForm); currentEvent={...fixture,guestWorkspace:{...data,rsvpForm:{...data.rsvpForm,allowSelfAdded:true}}};
let publicNodes=()=>render(GuestPublicForm,{id:'e',kind:'rsvp'});
for(const [pattern,value] of [[/your name|full name/i,'Unknown'],[/phone/i,'+2348999999999'],[/will you be coming/i,'Yes']]) {
 const question=currentEvent.guestWorkspace.rsvpForm.questions.find(q=>pattern.test(q.label));
 if(question) { const label=publicNodes().find(n=>n.type==='label' && text(n).includes(question.label)); const input=walk(label).find(n=>['input','select'].includes(n.type)); input.props.onChange({target:{value}}); }
}
// Fill the remaining required fields so membership is the deciding validation.
for(const q of currentEvent.guestWorkspace.rsvpForm.questions.filter(q=>q.required)) {
 const label=publicNodes().find(n=>n.type==='label' && text(n).includes(q.label)); const field=walk(label).find(n=>['input','select','textarea'].includes(n.type)); if(!field.props.value) field.props.onChange({target:{value:q.type==='Number'?'1':q.type==='Yes or no'?'Yes':'unknown@example.test'}});
}
const count=currentEvent.guestWorkspace.guests.length; submit(publicNodes()); assert.equal(currentEvent.guestWorkspace.guests.length,count); assert(text(publicNodes()).includes('already on the list'));
// Compose schedules only selected channels, edits the same queue entry, and cancels without a run.
state.delete(EventGuestMessagesPanel); data={...emptyGuestWorkspace(),sampleSeeded:true,guests:[person('Ada',{email:'ada@example.test',phone:'+2348000000000'})]};
const messageProps=()=>({event:fixture,data,save,notice(){},onCloseRequest(){}}), messages=()=>render(EventGuestMessagesPanel,messageProps());
const { BuyCreditsButton, CreditCost } = require('../src/components/planner/credit-action.tsx');
const { getCreditBalance } = require('../src/lib/planner-credits.ts');
const setCredits = legacyBalance => local.set(walletKey, JSON.stringify({ legacyBalance, purchases: [], usages: [] }));
const messageAction = (label) => messages().find(node => node.type === stubs['@/components/ui/button.Button'] && text(node) === label);
button(messages(),'Compose message').props.onClick();
messages().find(n => n.props?.label === 'Subject').props.onChange({ target: { value: 'Draft at checkout' } });
button(messages(),'WhatsApp').props.onClick();
const quote = messages().find(node => node.type === CreditCost);
assert.equal(quote.props.required, .01);
assert.equal(quote.props.balance, 0);
assert.equal(messageAction('Send now'), undefined);
const buy = messages().find(node => node.type === BuyCreditsButton);
assert(buy.props.returnTo.includes('action=compose-message'));
buy.props.prepare();
state.delete(EventGuestMessagesPanel);
const restored = render(EventGuestMessagesPanel, { ...messageProps(), resumeMessage: true });
assert.equal(restored.find(n => n.props?.label === 'Subject').props.value, 'Draft at checkout');
assert.equal(button(restored, 'WhatsApp').props['aria-pressed'], true);
assert.equal(data.messageRuns.length, 0);

button(messages(), 'WhatsApp').props.onClick();
messages().find(n => n.props?.label === 'Message body').props.onChange({ target: { value: 'See you soon' } });
messages().find(n => n.props?.label === 'Reply-to email').props.onChange({ target: { value: 'planner@example.test' } });
messageAction('Send now').props.onClick();
assert.equal(data.messageRuns.length, 1, 'Free email can send at zero balance');
assert.equal(getCreditBalance(), 0);
data = { ...data, messageRuns: [] };
setCredits(1);
button(messages(),'Compose message').props.onClick();
messages().find(n=>n.props?.label==='Subject').props.onChange({target:{value:'Scheduled greeting'}});
messages().find(n=>n.props?.label==='Message body').props.onChange({target:{value:'See you soon'}});
button(messages(),'Email').props.onClick(); button(messages(),'WhatsApp').props.onClick(); button(messages(),'SMS').props.onClick(); button(messages(),'Send later').props.onClick();
messages().find(n=>n.props?.['aria-label']==='Scheduled send date and time').props.onChange({target:{value:'2099-01-02T10:00'}});
button(messages(),'Schedule message').props.onClick();
assert.equal(data.scheduledMessages.length,1); assert.deepEqual(data.scheduledMessages[0].channels,['WhatsApp','SMS']); assert.equal(data.messageRuns.length,0);
button(messages(),'Edit schedule').props.onClick(); messages().find(n=>n.props?.['aria-label']==='Scheduled send date and time').props.onChange({target:{value:'2099-01-03T10:00'}}); button(messages(),'Update schedule').props.onClick();
assert.equal(data.scheduledMessages.length,1); assert.equal(data.scheduledMessages[0].scheduledFor,'2099-01-03T09:00:00.000Z'); button(messages(),'Cancel send').props.onClick(); assert.equal(data.scheduledMessages[0].status,'cancelled'); assert.equal(data.messageRuns.length,0);
// Check-in uses the shared composer, including scheduled sends, and can find a guest by PIN.
let gateRequest;
data={...data,guests:[person('Arriving',{phone:'+2348000000000',rsvp:'coming'}),person('Declined',{phone:'+2348000000001',rsvp:'not-coming'})]};
const checkin=()=>render(EventCheckinPanel,{event:fixture,data,save,notice(){},onComposeCodes:(ids,later=false)=>{gateRequest={ids,later};}});
button(checkin(),'Send codes').props.onClick(); assert.deepEqual(gateRequest,{ids:['Arriving'],later:false});
button(checkin(),'Gate settings').props.onClick(); button(checkin(),'Open composer').props.onClick(); assert.deepEqual(gateRequest,{ids:['Arriving'],later:true});
checkin().find(n=>n.props?.['aria-label']==='Search check-in list').props.onChange({target:{value:guestGatePin('Arriving')}});
assert(text(checkin()).includes('Arriving'));
state.delete(EventGuestMessagesPanel);
nodes=render(EventGuestMessagesPanel,{...messageProps(),composeKind:'gate-codes',recipientIds:['Arriving'],sendLater:true});
assert(text(nodes).includes('Compose gate codes')); assert(nodes.some(n=>n.props?.['aria-label']==='Scheduled send date and time'));
state.delete(EventGuestMessagesPanel);
nodes=render(EventGuestMessagesPanel,{...messageProps(),composeKind:'gate-codes',recipientIds:[]});
assert(/Sending to\s+0\s+guest/.test(text(nodes)));
// The same locked-slot upgrade prompt is available on the Collect form list.
nodes=render(CollectFormsWorkspace,{event:fixture,data,save,renderForm(){}}); assert(nodes.some(n=>n.type===stubs.EventTierChip && n.props.slotKind==='collect' && n.props.mode==='locked-slot'));
Object.assign(React,originalHooks); Module._load=originalLoad;
console.log('Guest feedback checks passed: quick add/edit, groups/headcounts, Collect isolation/branding, private RSVP, schedule/time zones/cancellation and PINs.');
