// Isolated role fixtures: no user data, network or account actions.
const assert = require('node:assert/strict'), fs = require('node:fs'), Module = require('node:module'), ts = require('typescript');
Module._extensions['.ts'] = (mod, file) => mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: 1, target: 9 } }).outputText, file);
const storage = new Map(), session = new Map(); let fail = false;
global.window = { localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => { if (fail) throw Error('Storage unavailable'); storage.set(key, value); } }, sessionStorage: { getItem: key => session.get(key) ?? null }, dispatchEvent() {} };
const roles = require('../src/lib/planner-roles.ts');
const all = roles.permissionGroups.flatMap(group => group.permissions);
assert.equal(new Set(all.map(permission => permission.id)).size, all.length);
assert(all.every(permission => permission.name && permission.description && ['CREATE', 'UPDATE', 'DELETE', 'READ'].includes(permission.kind)));
const admin = roles.ownerRole(), support = roles.starterRoles[1], coordinator = roles.starterRoles[2];
assert.equal(admin.permissions.length, all.length);
for (const group of roles.permissionGroups) {
  assert.equal(roles.groupLevel(group, admin.permissions), 'full');
  assert(!group.permissions.some(permission => support.permissions.includes(permission.id) && (permission.kind === 'DELETE' || group.security)));
}
assert.equal(coordinator.scope, 'assigned');
assert.deepEqual(coordinator.permissions.filter(id => id.startsWith('budgets.')), ['budgets.read']);
for (const area of ['tasks', 'guests', 'agenda', 'vendors']) assert(coordinator.permissions.includes(`${area}.update`));
const clients = roles.permissionGroups.find(group => group.id === 'clients');
const copy = { ...support, id: 'custom-fixture', name: 'Vendor liaison', starter: false, permissions: [...support.permissions] };
for (const [level, expected] of [['none', []], ['view', ['clients.read']], ['full', clients.permissions.map(permission => permission.id)]]) {
  const next = roles.setGroupLevel(copy, clients, level);
  assert.equal(roles.groupLevel(clients, next.permissions), level);
  assert.deepEqual(next.permissions.filter(id => id.startsWith('clients.')), expected);
  assert(next.permissions.includes('tasks.update'), 'Changing one group preserves another');
}
assert.equal(roles.groupLevel(clients, ['clients.read', 'clients.update']), 'custom');
assert.equal(roles.groupLevel(clients, ['clients.create']), 'custom');
roles.saveTeamRole(copy);
assert.equal(roles.readTeamRoles().find(role => role.id === copy.id).name, 'Vendor liaison');
assert.throws(() => roles.saveTeamRole({ ...copy, id: 'duplicate' }), /already exists/);
assert.throws(() => roles.saveTeamRole({ ...copy, permissions: ['made-up.delete'] }), /role name/);
assert.throws(() => roles.saveTeamRole({ ...copy, name: ' '.repeat(4) }), /role name/);
assert.throws(() => roles.saveTeamRole({ ...admin, permissions: [] }), /Super admin is read-only/);
assert.deepEqual(roles.setGroupLevel(admin, clients, 'none'), admin, 'Super admin cannot be restricted through group controls');
storage.set('nxtevnt.planner.roles.v1', JSON.stringify([...roles.readTeamRoles().filter(role => role.id !== 'super-admin'), { ...admin, name: 'Tampered admin', scope: 'assigned', permissions: [] }]));
assert.deepEqual(roles.readTeamRoles().find(role => role.id === 'super-admin'), admin, 'Existing restricted Super admin is restored on read');
assert.equal(roles.roleForStaff(roles.readTeamRoles(), { roleId: 'super-admin', role: 'Lead planner', eventScope: 'assigned' }).scope, 'all');
const sectionIds = roles.permissionSections.flatMap(section => section.groups);
assert.deepEqual(roles.permissionSections.map(section => section.name), ['Events', 'Finances', 'Communication']);
assert.equal(new Set(sectionIds).size, sectionIds.length, 'Each group appears once');
assert.deepEqual([...sectionIds].sort(), roles.permissionGroups.map(group => group.id).sort(), 'No permissions are lost when grouped');
const create = roles.permissionGroups.find(group => group.id === 'events').permissions.find(permission => permission.id === 'events.create');
assert.equal(create.name, 'Create event');
assert.equal(create.kind, 'CREATE');
const editableAdminCopy = roles.saveTeamRole({ ...admin, id: 'admin-copy', name: 'Admin copy', starter: false });
assert.equal(roles.groupLevel(clients, roles.setGroupLevel(editableAdminCopy, clients, 'view').permissions), 'view', 'A copy can be customised');
assert.equal(roles.ownerRole().permissions.length, all.length, 'Owner retains full access regardless of shared role edits');
session.set('nxtevnt.planner.staff-id', 'staff-fixture');
assert.throws(() => roles.saveTeamRole({ ...copy, name: 'Unauthorised' }), /Only the account owner/);
session.clear(); fail = true;
assert.throws(() => roles.saveTeamRole({ ...copy, name: 'Failed edit' }), /Storage unavailable/);
assert.equal(roles.readTeamRoles().find(role => role.id === copy.id).name, 'Vendor liaison', 'A failed save preserves the previous role');
console.log('PASS: complete permission metadata, starter policies, isolated group levels, custom states, role validation, persistence, owner protection and staff write guards.');
