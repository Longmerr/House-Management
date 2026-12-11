export type Resident = { id: string; name: string; weight: number };
export type House = {
  id: string;
  name: string;
  address: string;
  rent: number;
  rentMethod: "equal" | "custom";
  rentShares?: Record<string, number>;
  residents: Resident[];
};
export type Expense = {
  id: string;
  houseId: string;
  name: string;
  category: string;
  amount: number;
  month: string;
  method: "equal" | "weighted" | "custom";
  weights?: Record<string, number>;
  custom?: Record<string, number>;
  paid: boolean;
};
export type Activity = { id: string; houseId?: string; name: string; detail: string; amount: number; time: string };
export type Page = "dashboard" | "bills" | "report" | "settings";
export type Currency = "USD" | "VND";
export type Theme = "light" | "dark";
export type PersistedData = { houses: House[]; expenses: Expense[]; activity: Activity[] };
export type AppDialogState = {
  title: string;
  description: string;
  confirmLabel: string;
  inputLabel?: string;
  initialValue?: string;
  onConfirm: (value?: string) => void;
};

export const STORAGE_KEY = "household-expense-data";
export const WORKSPACE_OPEN_KEY = "household-manager-open";
export const WORKSPACE_PAGE_KEY = "household-manager-page";
export const CURRENT_MONTH = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;
export const categories = ["Electricity", "Water", "Wi-Fi", "Service Fee", "Other"];
export const breakdownCategories = ["Rent", ...categories];
export const expenseNameSuggestions: Record<string, string> = {
  Electricity: "Electricity bill",
  Water: "Water bill",
  "Wi-Fi": "Internet bill",
  "Service Fee": "Service fee",
  Other: "Other expense",
};
export const colors: Record<string, string> = {
  Rent: "#806af5",
  Electricity: "#8da9df",
  Water: "#e5aa6f",
  "Wi-Fi": "#72b5ad",
  "Service Fee": "#d68d91",
  Other: "#b9beca",
};
const expenseNameTranslations: Record<string, string> = {
  "monthly rent": "Tiền thuê nhà",
  "electricity bill": "Tiền điện",
  "water bill": "Tiền nước",
  "internet bill": "Tiền Internet",
  "service fee": "Phí dịch vụ",
  "other expense": "Chi phí khác",
};
const categoryTranslations: Record<string, string> = {
  Rent: "Tiền thuê nhà",
  Electricity: "Điện",
  Water: "Nước",
  "Wi-Fi": "Internet",
  "Service Fee": "Phí dịch vụ",
  Other: "Khác",
};

export const emptyData: PersistedData = { houses: [], expenses: [], activity: [] };

export function readData(): PersistedData {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return structuredClone(emptyData);
  try {
    const parsed: unknown = JSON.parse(saved);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "houses" in parsed &&
      "expenses" in parsed &&
      "activity" in parsed
    ) {
      const source = parsed as { houses: House[]; expenses: Expense[]; activity: Activity[] };
      const houses = source.houses.map((house, houseIndex) => ({
        ...house,
        id: String(house.id),
        rentMethod: house.rentMethod === "custom" ? "custom" as const : "equal" as const,
        rentShares: house.rentShares
          ? Object.fromEntries(house.residents.map((resident, residentIndex) => {
            const id = String(resident.id ?? `${houseIndex}-${residentIndex}`);
            return [id, Number(house.rentShares?.[id] ?? house.rentShares?.[resident.name]) || 0];
          }))
          : undefined,
        residents: house.residents.map((resident, residentIndex) => ({
          id: String(resident.id ?? `${houseIndex}-${residentIndex}`),
          name: resident.name,
          weight: Number(resident.weight) || 1,
        })),
      }));
      const expenses = source.expenses.map((expense) => {
        const house = houses.find((item) => item.id === String(expense.houseId)) || houses[0];
        let custom: Record<string, number> | undefined;
        if (expense.method === "custom") {
          if (expense.custom) {
            custom = Object.fromEntries(house.residents.map((resident) => [
              resident.id,
              Number(expense.custom?.[resident.id] ?? expense.custom?.[resident.name]) || 0,
            ]));
          } else if (house.residents.length) {
            const cents = Math.round(expense.amount * 100);
            const base = Math.floor(cents / house.residents.length);
            let remainder = cents - base * house.residents.length;
            custom = Object.fromEntries(house.residents.map((resident) => {
              const share = base + (remainder-- > 0 ? 1 : 0);
              return [resident.id, share / 100];
            }));
          }
        }
        return { ...expense, id: String(expense.id), houseId: house.id, custom };
      });
      const activity = source.activity.map((item, index) => {
        const previous = item as Activity & { person?: string; action?: string; item?: string };
        return {
          id: String(previous.id ?? `activity-${index}`),
          name: previous.name ?? previous.person ?? "Household",
          detail: previous.detail ?? `${previous.action ?? "updated"} ${previous.item ?? "a bill"}`,
          amount: Number(previous.amount) || 0,
          time: previous.time ?? "Recently",
          houseId: previous.houseId ?? houses[0]?.id,
        };
      });
      return { houses, expenses, activity };
    }
    throw new Error("Saved household data has an unexpected shape.");
  } catch (error) {
    console.error("Could not load household data.", error);
    return structuredClone(emptyData);
  }
}

export function formatNumericInput(value: string) {
  if (!value) return "";
  const [integer, decimal] = value.split(".");
  const groupedInteger = integer.replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return decimal === undefined ? groupedInteger : `${groupedInteger}.${decimal}`;
}

export function normalizeNumericInput(value: string) {
  const numeric = value.replace(/[^\d.]/g, "");
  const decimalIndex = numeric.indexOf(".");
  return decimalIndex < 0
    ? numeric
    : `${numeric.slice(0, decimalIndex + 1)}${numeric.slice(decimalIndex + 1).replace(/\./g, "")}`;
}

export function getCaretPosition(formattedValue: string, logicalPosition: number) {
  let logicalIndex = 0;
  for (let index = 0; index < formattedValue.length; index++) {
    if (formattedValue[index] === ",") continue;
    if (logicalIndex === logicalPosition) return index;
    logicalIndex++;
  }
  return formattedValue.length;
}

export function parseNumericInput(value: FormDataEntryValue | null) {
  return Number(String(value ?? "").replace(/,/g, ""));
}

export function allocateAmount(amount: number, weights: number[], precision = 2) {
  const scale = 10 ** precision;
  const totalUnits = Math.max(0, Math.round(amount * scale));
  if (!weights.length) return [];
  const weightTotal = weights.reduce((sum, weight) => sum + weight, 0);
  if (weightTotal <= 0) {
    const base = Math.floor(totalUnits / weights.length);
    let remainder = totalUnits - base * weights.length;
    return weights.map(() => base + (remainder-- > 0 ? 1 : 0));
  }
  const exactShares = weights.map((weight) => totalUnits * weight / weightTotal);
  const shares = exactShares.map(Math.floor);
  let remainder = totalUnits - shares.reduce((sum, share) => sum + share, 0);
  const priority = exactShares
    .map((share, index) => ({ index, fraction: share - shares[index] }))
    .sort((left, right) => right.fraction - left.fraction || left.index - right.index);
  for (let index = 0; index < remainder; index++) shares[priority[index].index]++;
  return shares;
}

export function calculateExpenseShares(expense: Expense, residents: Resident[], currency: Currency) {
  const precision = currency === "VND" ? 0 : 2;
  if (expense.method === "custom" && expense.custom) return calculateCustomShares(expense.amount, expense.custom, residents, precision);
  if (expense.method === "weighted") {
    return allocateAmount(expense.amount, residents.map((resident) => {
      const weight = Number(expense.weights?.[resident.id] ?? resident.weight);
      return Number.isFinite(weight) && weight > 0 ? weight : 0;
    }), precision);
  }
  return allocateAmount(expense.amount, residents.map(() => 1), precision);
}

export function calculateCustomShares(amount: number, custom: Record<string, number>, residents: Resident[], precision: number) {
  const scale = 10 ** precision;
  const customUnits = residents.map((resident) => Math.max(0, Math.round((custom[resident.id] || 0) * scale)));
  const customTotal = customUnits.reduce((sum, share) => sum + share, 0);
  if (customTotal === Math.round(amount * scale)) return customUnits;
  return allocateAmount(amount, customUnits, precision);
}

export function formatMoney(value: number, currency: Currency) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    currencyDisplay: currency === "VND" ? "code" : "symbol",
    maximumFractionDigits: currency === "VND" ? 0 : 2,
  }).format(value || 0);
}

export function formatMonth(month: string) {
  return new Date(`${month}-02T00:00:00`).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

export function formatVietnameseMonth(month: string) {
  return new Date(`${month}-02T00:00:00`).toLocaleDateString("vi-VN", { month: "long", year: "numeric" });
}

export function translateExpenseName(name: string, category: string) {
  return expenseNameTranslations[name.trim().toLowerCase()] || `${name} (${categoryTranslations[category] || category})`;
}
