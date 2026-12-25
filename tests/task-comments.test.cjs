// Isolated read-receipt fixtures; no account or real event data is touched.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), Module = require('node:module'), ts = require('typescript');
const root = path.resolve(__dirname, '..'), load = Module._load, storage = new Map();
for (const ext of ['.ts', '.tsx']) Module._extensions[ext] = (mod, file) => mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: 1, target: 9, jsx: 4, esModuleInterop: true } }).outputText, file);
Module._load = function(id, parent, main) { return load.call(this, id.startsWith('@/') ? path.join(root, 'src', id.slice(2)) : id, parent, main); };
global.window = { localStorage: { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value) }, dispatchEvent() {}, addEventListener() {}, removeEventListener() {} };
const model = require('../src/lib/task-comments.ts');
const comments = [
 { id: 'later', author: 'Tunde', authorRole: 'team', body: 'Quote received', createdAt: '2026-01-13T09:20:00Z' },
 { id: 'self', author: 'Ada', authorRole: 'team', body: 'Ask for delivery', createdAt: '2026-01-12T09:20:00Z' },
 { id: 'client', author: 'Ngozi', authorRole: 'client', body: 'Please include setup', createdAt: '2026-01-11T09:20:00Z' },
];
const task = { id: 'shared-id', title: 'Confirm venue', comments };
const before = JSON.stringify(task);
assert.deepEqual(model.orderedTaskComments(comments).map(row => row.id), ['client', 'self', 'later']);
assert.deepEqual(model.unreadTaskComments(task, [], 'Ada').map(row => row.id), ['later', 'client']);
assert.deepEqual(model.unreadTaskComments(task, ['later'], 'Ada').map(row => row.id), ['client']);
assert.equal(model.taskCommentRole(comments[2]), 'Client');
assert.equal(model.taskCommentRole({ author: 'Ngozi' }, 'Ngozi'), 'Client');
assert.equal(model.taskCommentRole({ author: 'Tunde' }), 'Team');
assert(model.taskCommentTime(comments[0].createdAt).includes('2026'));
assert(model.taskCommentTime(comments[0].createdAt).includes('AM'));
model.markTaskCommentsRead('event-one', task, 'Ada');
let reads = JSON.parse(storage.get('nxtevnt.planner.task-comment-reads.v1'));
assert.deepEqual(reads[JSON.stringify(['ada', 'event-one', 'shared-id'])], ['later', 'self', 'client']);
assert.equal(reads[JSON.stringify(['ada', 'event-two', 'shared-id'])], undefined, 'Task IDs are scoped to their event');
assert.equal(reads[JSON.stringify(['tunde', 'event-one', 'shared-id'])], undefined, 'Reads are scoped to the viewer');
const incoming = { ...task, comments: [...comments, { id: 'new', author: 'Tunde', body: 'Delivery confirmed', createdAt: '2026-01-14T09:20:00Z' }] };
assert.deepEqual(model.unreadTaskComments(incoming, reads[JSON.stringify(['ada', 'event-one', 'shared-id'])], 'Ada').map(row => row.id), ['new']);
model.markTaskCommentsRead('event-two', task, 'Ada');
model.markTaskCommentsRead('event-one', incoming, 'Ada');
reads = JSON.parse(storage.get('nxtevnt.planner.task-comment-reads.v1'));
assert.equal(reads[JSON.stringify(['ada', 'event-one', 'shared-id'])].length, 4);
assert.equal(reads[JSON.stringify(['ada', 'event-two', 'shared-id'])].length, 3);
model.markTaskCommentsRead('event-one', incoming, 'Ada');
assert.equal(JSON.parse(storage.get('nxtevnt.planner.task-comment-reads.v1'))[JSON.stringify(['ada', 'event-one', 'shared-id'])].length, 4);
assert.equal(JSON.stringify(task), before, 'Reading never changes status, assignment or the conversation');
storage.set('nxtevnt.planner.task-comment-reads.v1', '{broken');
model.markTaskCommentsRead('event-one', task, 'Ada');
assert.equal(Object.keys(JSON.parse(storage.get('nxtevnt.planner.task-comment-reads.v1'))).length, 1);
const { appendTaskComment } = require('../src/lib/planner-task-moves.ts');
const event = { id: 'event-one', sections: { tasks: [task] } };
const posted = appendTaskComment(event, task.id, { id: 'posted', body: '  Saved with role  ', author: 'Ada', authorRole: 'team', createdAt: '2026-01-15T09:20:00Z' });
assert.equal(posted.sections.tasks[0].comments.at(-1).body, 'Saved with role');
assert.equal(posted.sections.tasks[0].comments.at(-1).authorRole, 'team');
assert.equal(task.comments.length, 3);
console.log('PASS: oldest-first conversations, Client/Team labels, date years, own-comment exclusion, viewer/event/task read isolation, new incoming comments, idempotent read receipts, corrupt storage recovery and role-preserving posting.');
