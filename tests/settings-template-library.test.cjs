// Synthetic templates only; persistence and preview contracts, no network or real event writes.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
const root=path.resolve(__dirname,'..'),load=Module._load,store=new Map();
for(const ext of ['.ts','.tsx'])Module._extensions[ext]=(mod,file)=>mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:1,target:9,jsx:4,esModuleInterop:true}}).outputText,file);
Module._load=function(id,parent,main){if(id==='@/components/ui/icons')return new Proxy({},{get:()=>()=>null});return load.call(this,id.startsWith('@/')?path.join(root,'src',id.slice(2)):id,parent,main)};
global.window={localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},dispatchEvent(){},addEventListener(){},removeEventListener(){}};
const agenda=require('../src/lib/agenda-templates.ts'),budget=require('../src/lib/planner-budget-templates.ts'),tasks=require('../src/lib/planner-task-templates.ts'),control=require('../src/lib/control-room-templates.ts');
const row={title:'Arrivals',time:'09:00',fields:{track:'program',duration:30,visibility:'guests',dayOffset:0,location:'Main hall'}};
const a=agenda.createAgendaTemplate({name:'My timeline',description:'Doors and reception',track:'program',rows:[row]});assert(a.custom);assert.equal(JSON.parse(store.get('nxtevnt.planner.agenda-templates.v1'))[0].rows[0].fields.location,'Main hall');assert.throws(()=>agenda.createAgendaTemplate({...a}),/exists/);assert.throws(()=>agenda.createAgendaTemplate({...a,name:'Invalid timing',rows:[{...row,time:'bad'}]}),/start time/);
assert.throws(()=>agenda.createAgendaTemplate({...a,name:'Out of range day',rows:[{...row,fields:{...row.fields,dayOffset:99999999}}]}),/start time/);
const b=budget.createBudgetTemplate({name:'My budget',description:'Mixed pricing',baselineGuests:100,items:[{group:'Venue',name:'Hall',pricedAs:'flat-fee',unitPrice:1000},{group:'Food',name:'Dinner',pricedAs:'per-guest',unitPrice:20}]});assert.equal(b.items.length,2);assert.throws(()=>budget.createBudgetTemplate({...b,name:'Invalid price',items:[{...b.items[0],unitPrice:-1}]}),/pricing/);
const m=tasks.createMilestoneTemplate({name:'My milestones',description:'A simple journey',milestones:[{title:'Venue',daysBefore:30,tasks:[{title:'Book hall',daysBefore:45,priority:'high'}]}]});assert.equal(m.milestones[0].tasks[0].priority,'high');assert.throws(()=>tasks.createMilestoneTemplate({...m,name:'Empty task',milestones:[{title:'Venue',tasks:[{title:' '}]}]}),/named task/);
const c=control.createControlTemplate('My crew plan',[{title:'Security',detail:'Gate A',plan:'Call backup',shown:true}]);assert.equal(control.readControlTemplates()[0].posts[0].plan,'Call backup');assert.throws(()=>control.createControlTemplate('Bad crew plan',[{title:'',detail:''}]),/named post/);
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),{TemplatePreview}=require('../src/components/planner/business/template-preview.tsx');
for(const template of [{kind:'agenda',value:a},{kind:'budgets',value:b},{kind:'milestones',value:m},{kind:'questionnaires',value:{id:'q',title:'Brief',category:'Wedding',sections:[{id:'s',title:'Preferences',questions:[{id:'q1',label:'Choose a colour',type:'single',required:false,options:['Gold','White']}]}]}}]){const html=renderToStaticMarkup(React.createElement(TemplatePreview,{template}));assert(html.includes('<details'));assert(html.includes('<summary'));if(template.kind==='milestones')assert(html.includes('Book hall'));if(template.kind==='budgets')assert(html.includes('2,000'));if(template.kind==='questionnaires')assert(html.includes('Gold')&&html.includes('Optional'));}
console.log('PASS: all structured template types save to their existing libraries, reject invalid/duplicate input, preserve complete details, and render accessible disclosure previews.');

// Editing keeps the saved identity, validates concurrent changes and protects system originals.
for(const [api,create,remove,original,key,system] of [
 [agenda,'createAgendaTemplate','deleteAgendaTemplate',a,'nxtevnt.planner.agenda-templates.v1',agenda.starterAgendaTemplates[0]],
 [budget,'createBudgetTemplate','deleteBudgetTemplate',b,'nxtevnt.planner.budget-templates.v1',require('../src/lib/event-setup-templates.ts').budgetTemplates[0]],
 [tasks,'createMilestoneTemplate','deleteMilestoneTemplate',m,'nxtevnt.planner.task-templates.v1',require('../src/lib/event-setup-templates.ts').milestoneTemplates[0]],
]){
 const edited=api[create]({...original,name:original.name+' edited'},original);
 assert.equal(edited.id,original.id);assert.equal(JSON.parse(store.get(key)).length,1);
 assert.throws(()=>api[create]({...original,name:'Stale version'},original),/changed/);
 assert.throws(()=>api[create]({...system,name:'Cannot overwrite'},system),/System/);
 assert.throws(()=>api[remove](system.id),/System/);
 const eventCopy=structuredClone(edited);api[remove](edited.id);
 assert.equal(JSON.parse(store.get(key)).length,0);assert.equal(eventCopy.id,edited.id);
 assert.throws(()=>api[create]({...edited,name:'Deleted version'},edited),/cannot be edited/);
}
const questions=require('../src/lib/questionnaires.ts');
const q=questions.saveQuestionnaireTemplate({title:'Client brief',category:'Wedding',sections:[{id:'section',title:'Details',questions:[{id:'question',label:'Your priorities?',type:'long'}]}]});
const updated=questions.updateQuestionnaireTemplate(q,{...q,title:'Updated brief'});assert.equal(updated.id,q.id);assert.equal(updated.sections[0].questions[0].label,'Your priorities?');
assert.throws(()=>questions.updateQuestionnaireTemplate(q,{...q,title:'Stale brief'}),/changed/);
assert.throws(()=>questions.updateQuestionnaireTemplate(questions.starterTemplates[0],q),/System/);
assert.throws(()=>questions.deleteQuestionnaireTemplate(questions.starterTemplates[0].id),/System/);
questions.deleteQuestionnaireTemplate(q.id);
const {TemplateOriginBadge}=require('../src/components/planner/business/template-origin-badge.tsx');
assert(renderToStaticMarkup(React.createElement(TemplateOriginBadge)).includes('System'));
assert(renderToStaticMarkup(React.createElement(TemplateOriginBadge,{custom:true})).includes('Your template'));
console.log('PASS: saved template editing preserves IDs, stale edits are rejected, system originals are protected, deletion leaves copies intact, and origin tags distinguish both sources.');
