import type { Amount, Ingredient } from "./api";

const FRACTIONS: [number, string][] = [
  [1 / 8, "⅛"],
  [1 / 4, "¼"],
  [1 / 3, "⅓"],
  [3 / 8, "⅜"],
  [1 / 2, "½"],
  [5 / 8, "⅝"],
  [2 / 3, "⅔"],
  [3 / 4, "¾"],
  [7 / 8, "⅞"],
];

const UNITS: Record<string, string> = {
  gram: "g",
  kilogram: "kg",
  millilitre: "ml",
  litre: "L",
  teaspoon: "tsp",
  tablespoon: "tbsp",
};
const METRIC = ["g", "kg", "ml", "L", "cm"];
const COUNTABLE = ["cup", "clove", "can", "stick", "pod", "piece"];

const normaliseUnit = (unit: string) => {
  const singular = unit.replace(/s$/, "");
  return UNITS[singular] ?? (COUNTABLE.includes(singular) ? singular : unit);
};

const formatQuantity = (value: number, unit: string) => {
  const whole = Math.floor(value);
  const rest = value - whole;
  const fraction = FRACTIONS.find(([n]) => Math.abs(n - rest) < 0.005);
  if (fraction && !METRIC.includes(unit)) {
    return `${whole || ""}${fraction[1]}`;
  }
  return `${Number(value.toFixed(2))}`;
};

export const formatAmount = (amount: Amount, scale: number): string => {
  if (!amount.isNumeric) {
    return [amount.quantityRaw, amount.unit].filter(Boolean).join(" ");
  }
  const unit = normaliseUnit(amount.unit);
  const quantity = amount.quantity * scale;
  const plural = quantity > 1 && COUNTABLE.includes(unit) ? "s" : "";
  return [formatQuantity(quantity, unit), unit && unit + plural]
    .filter(Boolean)
    .join(" ");
};

/**
 * Combine an ingredient used in several steps into one line. Amounts are only
 * added together when they share a unit: 60 g + 2 tbsp stays as two amounts.
 */
export const totalIngredients = (ingredients: Ingredient[]) => {
  const totals = new Map<string, { name: string; amounts: Amount[] }>();
  for (const { name, amount } of ingredients) {
    const key = name.trim().toLowerCase();
    const entry = totals.get(key) ?? { name: name.trim(), amounts: [] };
    totals.set(key, entry);

    const same = entry.amounts.find(
      (a) =>
        a.isNumeric &&
        amount.isNumeric &&
        normaliseUnit(a.unit) === normaliseUnit(amount.unit)
    );
    if (same) {
      same.quantity += amount.quantity;
    } else if (amount.isNumeric || amount.quantityRaw) {
      entry.amounts.push({ ...amount });
    }
  }
  return [...totals.values()];
};
