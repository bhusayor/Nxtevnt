// Atomic monthly check-ins with partial, unrated drafts and existing private sharing preserved.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
const root=path.resolve(__dirname,'..'),load=Module._load,storage=new Map(),session=new Map();let fail=false;
for(const ext of ['.ts','.tsx'])Module._extensions[ext]=(mod,file)=>mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:1,target:9,jsx:4,esModuleInterop:true}}).outputText,file);
Module._load=function(id,parent,main){return load.call(this,id.startsWith('@/')?path.join(root,'src',id.slice(2)):id,parent,main);};
const memory=map=>({getItem:key=>map.get(key)||null,setItem(key,value){if(fail)throw Error('Storage full');map.set(key,value);},removeItem:key=>map.delete(key)});global.window={localStorage:memory(storage),sessionStorage:memory(session),dispatchEvent(){}};
const work=require('../src/lib/planner-business-workspace.ts');
const record=(id,month='2026-12')=>({id,memberId:id,month,rating:'Strong',note:'  Helpful note  ',updatedAt:'2026-12-28T12:00:00Z'});
work.saveStaffCheckIns([record('a')],[{memberId:'b',month:'2026-12',note:'Unrated draft',helpingOn:3}]);
assert.equal(work.readBusinessWorkspace().checkIns.length,1);assert.equal(work.readBusinessWorkspace().checkIns[0].note,'Helpful note');assert.equal(work.readBusinessWorkspace().checkInDrafts[0].note,'Unrated draft');
assert.deepEqual(work.visibleCheckIns(work.readBusinessWorkspace().checkIns,'b'),[],'Private batch notes are not shared');
const before=JSON.stringify(work.readBusinessWorkspace());
assert.throws(()=>work.saveStaffCheckIns([record('c'),{...record('b'),helpingOn:-1}]),/whole number/);assert.equal(JSON.stringify(work.readBusinessWorkspace()),before,'Invalid batch never partially writes');
assert.throws(()=>work.saveStaffCheckIns([record('c'),{...record('b'),sharedWith:'unknown'}]),/lead planner/);assert.equal(JSON.stringify(work.readBusinessWorkspace()),before);
fail=true;assert.throws(()=>work.saveStaffCheckIns([record('b')]),/Storage full/);assert.equal(JSON.stringify(work.readBusinessWorkspace()),before);fail=false;
work.saveStaffCheckIns([{...record('b'),helpingOn:3}]);assert.equal(work.readBusinessWorkspace().checkIns.length,2);assert.equal(work.readBusinessWorkspace().checkInDrafts.length,0,'Rating consumes the matching draft');
work.saveStaffCheckIns([{...record('a'),note:'Updated'}]);assert.equal(work.readBusinessWorkspace().checkIns.length,2,'Re-saving replaces rather than duplicates');
session.set('nxtevnt.planner.staff-id','a');assert.throws(()=>work.saveStaffCheckIns([record('c')]),/Only the business owner/);session.clear();
console.log('PASS: atomic batch validation/write failure, partial unrated drafts, helping-on counts, replacement, privacy and owner guard.');
