// UI/render and date-boundary fixtures only. No navigation or user storage writes.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript'),React=require('react');
const root=path.resolve(__dirname,'..'),original=Module._load;let slots=[],cursor=0;
Module._load=function(id,parent,main){
  if(id==='next/link')return({children,...props})=>React.createElement('a',props,children);
  if(id==='next/navigation')return{usePathname:()=>'/planner/events'};
  if(id==='@/components/nextevnt/brand-logo')return{BrandMark:()=>React.createElement('span',{'data-brand-mark':true})};
  if(id==='@/components/ui/icons')return new Proxy({},{get:(_,name)=>({weight,...props})=>React.createElement('svg',{...props,'data-icon':String(name)})});
  if(id==='@/lib/planner-credits')return{useCreditBalance:()=>1,usePlannerProExpiry:()=>null};
  if(id==='@/lib/planner-events')return{addGuestMilestoneToExistingEvents(){throw Error('No migration during render');}};
  if(id.startsWith('@/'))id=path.join(root,'src',id.slice(2));return original.call(this,id,parent,main);
};
for(const extension of ['.ts','.tsx'])Module._extensions[extension]=(mod,file)=>mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:1,target:9,jsx:4,esModuleInterop:true}}).outputText,file);
const {attentionDateRange,attentionInRange}=require('../src/lib/attention-date-range.ts');
const today='2026-10-26',all=attentionDateRange('all','','',today),week=attentionDateRange('week','','',today);
assert.deepEqual([week.start,week.end],['2026-10-26','2026-11-01']);
assert.deepEqual([attentionDateRange('month','','','2024-02-12').start,attentionDateRange('month','','','2024-02-12').end],['2024-02-01','2024-02-29']);
assert(attentionInRange({task:{dueDate:'2026-11-01'}},week));assert(!attentionInRange({task:{dueDate:'2026-11-02'}},week));
assert(attentionInRange({filterDate:today},attentionDateRange('today','','',today)),'Real payments use installment dates');
assert(attentionInRange({inquiry:{createdAt:today+'T09:00:00Z',eventDate:'2099-01-01'}},week),'Inquiries use received date, not preferred event date');
assert(!attentionInRange({vendorReply:{createdAt:'2026-10-25T09:00:00Z'}},week));
assert(attentionInRange({samplePayment:{date:today}},week));assert(attentionInRange({task:{}},all));assert(!attentionInRange({task:{}},week));
assert(!attentionDateRange('custom','2026-11-01','2026-10-01',today).valid);assert(!attentionDateRange('custom','2026-02-30','',today).valid);
assert(attentionInRange({filterDate:today},attentionDateRange('custom',today,'',today)));assert(!attentionInRange({filterDate:'2026-02-30'},attentionDateRange('custom','2026-02-01','2026-03-31',today)));
const {PlannerShell}=require('../src/components/planner/planner-shell.tsx'),{PlannerDesktopSidebar}=require('../src/components/planner/planner-desktop-sidebar.tsx');
const {WorkspaceAccountMenu}=require('../src/components/planner/workspace-account-menu.tsx');
const local = new Map(), session = new Map([['nxtevnt-account-type','planner'],['nxtevnt.planner.staff-id','staff'],['nxtevnt.signup.enquiry','pending'],['unrelated','keep']]);
global.window = {
  localStorage: { getItem: key => local.get(key) ?? null, setItem: (key, value) => local.set(key, value) },
  sessionStorage: { getItem: key => session.get(key) ?? null, removeItem: key => session.delete(key) },
  dispatchEvent() {},
};
React.useState=initial=>{const state=slots,i=cursor++;if(!(i in state))state[i]=typeof initial==='function'?initial():initial;return[state[i],v=>state[i]=typeof v==='function'?v(state[i]):v];};
React.useEffect=()=>{};
React.useSyncExternalStore=(_subscribe, read)=>read();
React.useRef=()=>({current:null});React.useId=()=>"account-actions";React.useCallback=callback=>callback;
const walk=n=>!n||typeof n!=='object'?[]:[n,...[n.props?.children].flat(Infinity).flatMap(walk)];
const render=(Component,props,state)=>{slots=state;cursor=0;return walk(Component(props));};
const shellState=[], sidebarState=[], menuState=[];
const draw=()=>render(PlannerShell,{children:'Content'},shellState);
const sidebar=()=>render(PlannerDesktopSidebar, draw().find(n=>n.type===PlannerDesktopSidebar).props,sidebarState);
let result=sidebar();assert.equal(result[0].props['data-collapsed'],true);
assert(result[0].props.className.includes('rounded-2xl'));assert(result[0].props.className.includes('w-16'));assert(draw().some(n=>n.props.className?.includes('lg:pl-20')));
for(const name of ['Overview','Events','Budget','Tasks','Vendors','Clients','Invoices','Profile','Team'])assert(result.some(n=>n.props['aria-label']===name));
for(const href of ['/planner/bookings','/planner/templates','/planner/guide','/planner/settings'])assert(!result.some(n=>n.props.href===href));
assert(result.some(n=>n.props.title==='Events'&&n.props['aria-current']==='page'));
result[0].props.onPointerEnter({pointerType:'mouse'});result=sidebar();assert.equal(result[0].props['data-collapsed'],false);
assert(result[0].props.className.includes('peer/workspace-sidebar'));
assert(draw().some(n=>n.props.className?.includes('lg:peer-data-[collapsed=false]/workspace-sidebar:pl-60')),'Content inset follows an expanded sidebar even when unpinned');
result.find(n=>n.props['aria-label']==='Pin sidebar').props.onClick();result[0].props.onPointerLeave({pointerType:'mouse'});
result=sidebar();assert.equal(result[0].props['data-pinned'],true);assert.equal(result[0].props['data-collapsed'],false);
result.find(n=>n.props['aria-label']==='Pin sidebar').props.onClick();assert.equal(sidebar()[0].props['data-collapsed'],true);
const account=()=>render(WorkspaceAccountMenu,sidebar().find(n=>n.type===WorkspaceAccountMenu).props,menuState);
let menu=account();assert(menu.some(n=>n.props['aria-label']==='Account menu for Amaka Okafor'));
menu.find(n=>n.type==='button').props.onClick();menu=account();
assert.equal(sidebar()[0].props['data-collapsed'],false,'An open account menu keeps the card expanded');
assert.deepEqual(menu.filter(n=>n.props.href).map(n=>n.props.href),['/planner/guide','/planner/settings','/login']);
menu.find(n=>n.props.href==='/login').props.onClick();
assert.deepEqual([...session],[['unrelated','keep']]);
assert(!account().some(n=>n.props['aria-label']==='Account actions'));
const dialog=fs.readFileSync(path.join(root,'src/components/planner/inquiry-detail-dialog.tsx'),'utf8');assert(dialog.includes('max-w-xl'));assert(dialog.includes('max-h-[85dvh]'));assert(!dialog.includes('max-w-3xl'));
const list=fs.readFileSync(path.join(root,'src/components/planner/inquiry-list.tsx'),'utf8');assert(list.includes('table-fixed'));assert(list.includes('min-w-[1080px]'));assert(list.includes('whitespace-nowrap'));
assert(fs.existsSync(path.join(root,'public/images/brand/nxtevnt-mark.png')));
console.log('PASS: floating sidebar, hover reflow, persistent pin, account actions, compact inquiry brief and structured table, due/received date filters with boundary/invalid/missing-date cases. Render/memory fixtures only.');
