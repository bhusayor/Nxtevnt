const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");
const React = require("react");

const load = Module._load;
const root = path.resolve(__dirname, "..");
const controls = {};
const control = name => controls[name] ??= () => null;
Module._load = function (id, parent, main) {
  if (id === "next/image") return { default: control("Image"), __esModule: true };
  if (id === "@/components/ui/icons" || id.startsWith("@/components/ui/")) {
    return new Proxy({}, { get: (_, name) => control(name) });
  }
  return load.call(this, id.startsWith("@/") ? path.join(root, "src", id.slice(2)) : id, parent, main);
};
for (const ext of [".ts", ".tsx"]) Module._extensions[ext] = (module, file) => {
  module._compile(ts.transpileModule(fs.readFileSync(file, "utf8"), { compilerOptions: { module: 1, target: 9, jsx: 4 } }).outputText, file);
};

const data = new Map();
global.window = {
  localStorage: { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) },
  dispatchEvent() {},
};
const { fitBudget, readFitPriorities } = require("../src/lib/budget-fit.ts");
const { budgetTemplates, budgetTemplateLines, estimateBudget, budgetEstimateTotal, priceBudgetLines } = require("../src/lib/event-setup-templates.ts");
const { saveFittedBudgetTemplate, getBudgetTemplates } = require("../src/lib/planner-budget-templates.ts");
const { planBudgetTemplate } = require("../src/lib/budget-template-plan.ts");
const { importBudgetData, repriceBudgetGuestItems, budgetItemsForEvent } = require("../src/lib/planner-budget.ts");
const { CreateEventBudgetFit } = require("../src/components/planner/create-event-budget-fit.tsx");

const items = [
  { name: "Small chops", group: "Catering & Drinks", pricedAs: "per-guest", unitPrice: 6000 },
  { name: "Photography", group: "Photography & Video", pricedAs: "flat-fee", unitPrice: 500000 },
  { name: "Reception flowers", group: "Decor & Styling", pricedAs: "per-quantity", unitPrice: 20000, quantity: 20 },
  { name: "Hall", group: "Venue & Rentals", pricedAs: "flat-fee", unitPrice: 500000 },
];
const template = { id: "fixture", name: "Reception template", description: "Fixture", baselineGuests: 100, items };
const original = JSON.stringify(template);
const total = (lines, guests = 100) => budgetEstimateTotal(priceBudgetLines(lines, guests));
const notes = "Food and photos matter most, décor can be simpler.";
const result = fitBudget(items, 100, 1900000, notes, {});
assert.deepEqual(result.kept, ["Catering & Drinks", "Photography & Video"]);
assert.deepEqual(result.trimFirst, ["Decor & Styling"]);
assert.equal(result.items[0].unitPrice, 6000);
assert.equal(result.items[1].unitPrice, 500000);
assert.equal(result.items[2].unitPrice, 15000);
assert.equal(result.items[2].quantity, 20);
assert.equal(result.items[3].unitPrice, 500000);
assert.equal(total(result.items), 1900000);
assert.equal(readFitPriorities("Keep food and photos and make décor simpler", items).directions.get(2), "trim");
assert.equal(readFitPriorities("Don't cut food. Reduce flowers", items).directions.get(0), "protect");
assert.deepEqual(readFitPriorities("Food and photos", items).kept, ["Catering & Drinks", "Photography & Video"]);
const even = fitBudget(items, 100, 1600000, "", {});
assert.deepEqual(even.kept, []);
assert.deepEqual(even.items.map(item => item.unitPrice), [4800, 400000, 16000, 400000]);
const edited = fitBudget(items, 100, 1400000, notes, { 2: { unitPrice: 15000, quantity: 10 }, 3: { unitPrice: 500000 } });
assert.equal(edited.items[2].quantity, 10);
assert.equal(total(edited.items), 1750000, "Impossible fits stay visibly over target and retain protected prices");
assert.equal(JSON.stringify(template), original);

for (const builtIn of budgetTemplates) {
  assert.equal(total(budgetTemplateLines(builtIn)), budgetEstimateTotal(estimateBudget(builtIn, 100)));
}
const fittedTemplate = saveFittedBudgetTemplate("Reception fit", template, 100, result.items);
assert(getBudgetTemplates().some(entry => entry.id === fittedTemplate.id));
assert.throws(() => saveFittedBudgetTemplate("Reception fit", template, 100, result.items), /already/);
assert.equal(total(fittedTemplate.items, 200), 2500000);
const groups = items.map(item => item.group);
const plan = planBudgetTemplate(fittedTemplate, groups, "fixture-event", "NGN", 100, true, [], []);
assert.deepEqual(plan.items.map(row => row.pricedAs), items.map(row => row.pricedAs));
importBudgetData(plan.groups, plan.items);
repriceBudgetGuestItems("fixture-event", 200);
const eventItems = budgetItemsForEvent("fixture-event");
assert.equal(eventItems.find(item => item.name === "Small chops").budgeted, 1200000);
assert.equal(eventItems.find(item => item.name === "Reception flowers").budgeted, 300000);

let state = [], cursor = 0, appliedItems;
React.useRef = value => state[cursor++] ??= { current: value };
React.useState = value => {
  const index = cursor++;
  if (!(index in state)) state[index] = typeof value === "function" ? value() : value;
  return [state[index], next => state[index] = typeof next === "function" ? next(state[index]) : next];
};
React.useEffect = () => {};
const props = { template, guests: 100, target: 1900000, originalItems: items, onApply: lines => { appliedItems = lines; }, onUndo: () => { appliedItems = undefined; } };
const walk = node => !node || typeof node !== "object" ? [] : [node, ...[node.props?.children].flat(Infinity).flatMap(walk)];
const text = node => node == null || typeof node === "boolean" ? "" : typeof node !== "object" ? String(node) : [node.props?.children].flat(Infinity).map(text).join("").trim();
const render = () => { cursor = 0; return walk(CreateEventBudgetFit({ ...props, appliedItems })); };
const has = (label, type = "button") => render().find(node => node.type === type && text(node) === label);
const click = (label, type) => { const button = has(label, type); assert(button, label); button.props.onClick(); };
click("Ask Nimi to fit this to the client’s budget");
render().find(node => node.type === controls.Textarea).props.onChange({ target: { value: notes } });
click("Fit it", controls.Button);
assert(text(render()[0]).includes("Protecting Catering & Drinks, Photography & Video. Trimming Decor & Styling first."));
assert.equal(appliedItems, undefined);
const hold = render().find(node => node.props?.["aria-label"] === "Hold Reception flowers");
hold.props.onClick();
click("Rebalance around edits", controls.Button);
click("Use this fit", controls.Button);
assert.equal(total(appliedItems), 1900000);
click("Save as template", controls.Button);
render().find(node => node.props?.label === "Template name").props.onChange({ target: { value: "Reviewed reception fit" } });
click("Save template", controls.Button);
assert(text(render()[0]).includes("Templates → Budgets"));
click("Undo", controls.Button);
assert.equal(appliedItems, undefined);
props.target = 2500000;
assert(!has("Ask Nimi to fit this to the client’s budget"));
console.log("PASS: priorities, even trims, protected and edited lines, price modes, inline confirmation, saved templates, guest repricing and undo.");
