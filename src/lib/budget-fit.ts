import { budgetEstimateTotal, priceBudgetLines, type BudgetTemplateLine } from "./event-setup-templates";

export type BudgetFit = { templateId: string; items: BudgetTemplateLine[]; previousItems?: BudgetTemplateLine[] };
export type FitLineEdit = { unitPrice: number; quantity?: number };
export type FitLineEdits = Record<number, FitLineEdit>;
type Direction = "protect" | "trim";

const categories = [
  { group: /cater|food|drink/, words: /\b(food|catering|caterer|drinks?|menu|small chops|meals?|hospitality|bar)\b/ },
  { group: /phot|video/, words: /\b(photography|photographers?|photos?|pictures?|video|videography|film|coverage)\b/ },
  { group: /decor|styl|floral/, words: /\b(decor|decorations?|flowers?|florals?|styling|lighting|centrepieces|centerpieces)\b/ },
  { group: /venue|rental/, words: /\b(venue|hall|rentals?|chairs?|tables?|seating)\b/ },
  { group: /music|entertain/, words: /\b(music|entertainment|band|dj|sound)\b/ },
  { group: /transport|logistic/, words: /\b(transport|logistics|buses|shuttles?)\b/ },
  { group: /stationery|print/, words: /\b(print|stationery|signage|invitations?)\b/ },
];
const normalize = (text: string) => text.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/[’‘]/g, "'");

export function readFitPriorities(text: string, items: readonly BudgetTemplateLine[]) {
  const directions = new Map<number, Direction>();
  const clauses = normalize(text).split(/[,;!?\n]|(?<!\d)\.(?!\d)|\b(?:but|while|however|whereas)\b|\band\s+(?=(?:keep|protect|trim|cut|make|simplify|reduce)\b|[\w ]{1,36}\b(?:(?:can|could|may|should) be|is less|are less)\b)/);
  for (const clause of clauses) {
    const hasTrim = /\b(?:trim|cut|reduce|simplif\w*|cheaper|simpler|less|lower|scale back|save on|flexible|basic|skip|do without|minimi[sz]\w*|secondary|not (?:a priority|important|needed)|(?:don't|do not) (?:need|care)|do(?:es)?(?:n't| not) matter)\b/.test(clause);
    const direction = hasTrim && !/\b(?:don't|do not|never) (?:cut|reduce|trim|simplify)\b/.test(clause) ? "trim" : "protect";
    items.forEach((item, index) => {
      const group = normalize(item.group);
      const topic = normalize(item.name).match(/[a-z]{3,}/g)?.filter(word => !["and", "the", "guest", "costs", "event", "for"].includes(word)) ?? [];
      const mentioned = categories.some(category => category.group.test(group) && category.words.test(clause))
        || topic.some(word => new RegExp(`\\b${word}s?\\b`).test(clause));
      if (mentioned) directions.set(index, direction);
    });
  }
  const kept = [...new Set(items.filter((_, index) => directions.get(index) === "protect").map(item => item.group))];
  const trimFirst = [...new Set(items.filter((_, index) => directions.get(index) === "trim").map(item => item.group))];
  return { directions, kept, trimFirst };
}

export function validBudgetLines(items: unknown): items is BudgetTemplateLine[] {
  return Array.isArray(items) && items.length > 0 && items.every(item => item && typeof item.group === "string" && item.group.trim()
    && typeof item.name === "string" && item.name.trim()
    && ["flat-fee", "per-guest", "per-quantity", "per-trip"].includes(item.pricedAs)
    && typeof item.unitPrice === "number" && item.unitPrice >= 0 && Number.isSafeInteger(Math.round(item.unitPrice * 100))
    && Math.abs(item.unitPrice * 100 - Math.round(item.unitPrice * 100)) < 0.001
    && (item.quantity === undefined || Number.isSafeInteger(item.quantity) && item.quantity > 0 && item.quantity <= 100_000));
}

export function fitBudget(items: readonly BudgetTemplateLine[], guests: number, target: number, priorities: string, edits: FitLineEdits) {
  const { directions, kept, trimFirst } = readFitPriorities(priorities, items);
  const rows = priceBudgetLines(items.map((item, index) => edits[index] ? { ...item, ...edits[index] } : item), guests);
  const targetCents = Math.round(target * 100);
  let over = Math.round(budgetEstimateTotal(rows) * 100) - targetCents;

  for (const trimPriority of [true, false]) {
    if (over <= 0) break;
    const adjustable = rows.filter((row, index) => row.amount > 0 && !edits[index] && directions.get(index) !== "protect" && (directions.get(index) === "trim") === trimPriority);
    const tierCents = Math.round(budgetEstimateTotal(adjustable) * 100);
    if (!tierCents) continue;
    const wanted = Math.max(0, tierCents - over);
    for (const row of adjustable) {
      const previousRate = Math.round(row.unitPrice * 100);
      const exactRate = previousRate * (wanted / tierCents);
      row.unitPrice = Math.floor(exactRate + 1e-9) / 100;
      row.amount = Math.round(row.unitPrice * 100) * row.quantity / 100;
    }
    let remainder = wanted - Math.round(budgetEstimateTotal(adjustable) * 100);
    // Recover fractional cents where unit counts allow without exceeding the target.
    for (const row of [...adjustable].sort((a, b) => a.quantity - b.quantity)) {
      const index = rows.indexOf(row);
      const available = Math.round((items[index].unitPrice - row.unitPrice) * 100);
      const extra = Math.min(available, Math.floor(remainder / row.quantity));
      row.unitPrice = (Math.round(row.unitPrice * 100) + extra) / 100;
      row.amount = Math.round(row.unitPrice * 100) * row.quantity / 100;
      remainder -= extra * row.quantity;
    }
    over = Math.round(budgetEstimateTotal(rows) * 100) - targetCents;
  }

  return { items: rows.map(({ group, name, pricedAs, quantity, unitPrice }) => ({
    group, name, pricedAs, unitPrice, ...(pricedAs === "per-quantity" || pricedAs === "per-trip" ? { quantity } : {}),
  })), kept, trimFirst, directions };
}
