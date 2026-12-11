import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App, { emptyData } from "./App";

const currentMonth = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;
const testData = {
  houses: [{
    id: "villa",
    name: "Modern Villa",
    address: "Brooklyn, New York",
    rent: 2400,
    residents: [
      { id: "jordan", name: "Long Phan", weight: 1.2 },
      { id: "alex", name: "Alex Morgan", weight: 1.2 },
      { id: "sam", name: "Sam Kim", weight: 1 },
    ],
  }],
  expenses: [
    { id: "rent", houseId: "villa", name: "Monthly rent", category: "Rent", amount: 2400, month: currentMonth, method: "equal" as const, paid: true },
    { id: "power", houseId: "villa", name: "Electricity bill", category: "Electricity", amount: 128.46, month: currentMonth, method: "weighted" as const, weights: { jordan: 1.2, alex: 1.2, sam: 1 }, paid: false },
    { id: "water", houseId: "villa", name: "Water & sewer", category: "Water", amount: 64.2, month: currentMonth, method: "equal" as const, paid: true },
    { id: "wifi", houseId: "villa", name: "Home internet", category: "Wi-Fi", amount: 59.99, month: currentMonth, method: "equal" as const, paid: false },
    { id: "service", houseId: "villa", name: "Building service fee", category: "Service Fee", amount: 85, month: currentMonth, method: "custom" as const, custom: { jordan: 30, alex: 30, sam: 25 }, paid: false },
    { id: "supplies", houseId: "villa", name: "Shared cleaning supplies", category: "Other", amount: 32.5, month: currentMonth, method: "equal" as const, paid: true },
  ],
  activity: [
    { id: "a1", houseId: "villa", name: "Alex Morgan", detail: "paid their share of Water & sewer", amount: 21.4, time: "Today, 10:42 AM" },
    { id: "a2", houseId: "villa", name: "You", detail: "added a new Electricity bill", amount: 128.46, time: "Yesterday, 4:18 PM" },
  ],
};

describe("property selection and household bills", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("household-expense-data", JSON.stringify(testData));
    vi.stubGlobal("crypto", { randomUUID: () => "new-expense-id" });
    vi.stubGlobal("fetch", vi.fn().mockImplementation((_url: string, options?: RequestInit) => Promise.resolve(
      options?.method === "PUT"
        ? { ok: true }
        : { ok: true, headers: { get: () => "false" }, json: async () => structuredClone(emptyData) },
    )));
  });

  it("opens the selected home's dashboard when its 3D model is clicked", async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole("heading", { name: "A place for everything." })).toBeInTheDocument();
    expect(testData.houses).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Next house" })).toBeInTheDocument();
    expect(screen.queryByText("Manage this home")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Open Modern Villa" }));
    expect(screen.getByRole("heading", { name: "Welcome home !" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back to Modern Villa selection" })).toBeInTheDocument();
    expect(screen.getByText("paid their share of Water & sewer")).toBeInTheDocument();
  });

  it("reopens the selected house and last workspace tab after a refresh", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    await user.click(screen.getByRole("button", { name: "Open Modern Villa" }));
    await user.click(screen.getByRole("button", { name: "Report" }));
    expect(localStorage.getItem("household-manager-open")).toBe("true");
    expect(localStorage.getItem("household-manager-page")).toBe("report");
    unmount();

    render(<App />);

    expect(screen.getByRole("heading", { name: "Report" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Each resident’s monthly share" })).toBeInTheDocument();
  });

  it("adds a home from the plus slide after the last home", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Next house" }));
    await user.click(screen.getByRole("button", { name: "Add a home" }));
    expect(screen.getByRole("dialog", { name: "Add a home" })).toBeInTheDocument();

    await user.type(screen.getByLabelText("Home name"), "Maple House");
    await user.click(screen.getByRole("button", { name: "Create home" }));

    expect(screen.getByRole("button", { name: "Open Maple House" })).toBeInTheDocument();
  });

  it("confirms house removal and deletes its bills and activity", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Remove Modern Villa" }));
    expect(screen.getByRole("dialog", { name: "Remove this home?" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(JSON.parse(localStorage.getItem("household-expense-data") || "{}").houses).toHaveLength(1);

    await user.click(screen.getByRole("button", { name: "Remove Modern Villa" }));
    await user.click(screen.getByRole("button", { name: "Remove home" }));

    const savedData = JSON.parse(localStorage.getItem("household-expense-data") || "{}");
    expect(savedData.houses).toHaveLength(0);
    expect(savedData.expenses).toHaveLength(0);
    expect(savedData.activity).toHaveLength(0);
    expect(screen.getByRole("heading", { name: "Welcome home." })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add a home" })).toBeInTheDocument();
  });

  it("opens each selected home on its own dashboard without the removed navigation tabs", async () => {
    const user = userEvent.setup();
    const secondHouse = {
      id: "lake-house",
      name: "Lake House",
      address: "Lakeview",
      rent: 1800,
      residents: [{ id: "lee", name: "Lee Chen", weight: 1 }],
    };
    localStorage.setItem("household-expense-data", JSON.stringify({
      ...testData,
      houses: [...testData.houses, secondHouse],
      expenses: [...testData.expenses, {
        ...testData.expenses[0],
        id: "lake-rent",
        houseId: secondHouse.id,
        name: "Lake House utility",
        category: "Other",
        amount: 750,
      }],
    }));
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Open Modern Villa" }));
    expect(screen.queryByRole("button", { name: "My Houses" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Payment Tracking" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Expense History" })).not.toBeInTheDocument();
    expect(document.querySelector(".active-home-card")).not.toBeInTheDocument();
    expect(document.querySelector(".manager-app")).toHaveClass("dark");

    await user.click(screen.getByRole("button", { name: /All homes/ }));
    await user.click(screen.getByRole("button", { name: "Next house" }));
    expect(screen.getByRole("button", { name: "Open Lake House" })).toHaveClass("slide-next");
    await user.click(screen.getByRole("button", { name: "Open Lake House" }));

    expect(screen.getByRole("heading", { name: "Welcome home !" })).toBeInTheDocument();
    expect(screen.getByText("For Lake House")).toBeInTheDocument();
    expect(screen.getAllByText("Lake House utility").length).toBeGreaterThan(0);
    expect(screen.queryByText("paid their share of Water & sewer")).not.toBeInTheDocument();
  });

  it("saves monthly rent in house settings", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Open Modern Villa" }));
    await user.click(screen.getByRole("button", { name: "Settings" }));
    const rentInput = screen.getByLabelText("Monthly rent amount");
    expect(screen.getByLabelText("Rent split method")).toHaveValue("equal");
    await user.clear(rentInput);
    await user.type(rentInput, "3100");
    expect(rentInput).toHaveValue("3,100");
    await user.click(screen.getByRole("button", { name: "Save house configuration" }));
    expect(rentInput).toHaveValue("3,100");
    await user.click(screen.getByRole("button", { name: "Dashboard" }));

    expect(screen.getAllByText("$3,100.00").length).toBeGreaterThan(0);
    expect(JSON.parse(localStorage.getItem("household-expense-data") || "{}").houses[0].rent).toBe(3100);
    expect(JSON.parse(localStorage.getItem("household-expense-data") || "{}").houses[0].rentMethod).toBe("equal");
  });

  it("saves and calculates a custom rent split", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Open Modern Villa" }));
    await user.click(screen.getByRole("button", { name: "Settings" }));
    await user.selectOptions(screen.getByLabelText("Rent split method"), "custom");
    await user.type(screen.getByLabelText("Long Phan"), "1,000");
    await user.type(screen.getByLabelText("Alex Morgan"), "800");
    await user.type(screen.getByLabelText("Sam Kim"), "600");
    await user.click(screen.getByRole("button", { name: "Save house configuration" }));

    const savedHouse = JSON.parse(localStorage.getItem("household-expense-data") || "{}").houses[0];
    expect(savedHouse.rentMethod).toBe("custom");
    expect(savedHouse.rentShares).toEqual({ jordan: 1000, alex: 800, sam: 600 });
    await user.click(screen.getByRole("button", { name: "Report" }));

    const report = screen.getByRole("heading", { name: "Each resident’s monthly share" }).closest(".resident-totals-panel")!;
    expect(report).toHaveTextContent("$1,127.58");
    expect(report).toHaveTextContent("$927.57");
    expect(report).toHaveTextContent("$715.00");
  });

  it("preserves saved custom rent settings when the API response lacks the newer fields", async () => {
    const user = userEvent.setup();
    const localHouse = {
      ...testData.houses[0],
      rentMethod: "custom" as const,
      rentShares: { jordan: 1200, alex: 800, sam: 400 },
    };
    localStorage.setItem("household-expense-data", JSON.stringify({ ...testData, houses: [localHouse] }));
    vi.stubGlobal("fetch", vi.fn().mockImplementation((_url: string, options?: RequestInit) => Promise.resolve(
      options?.method === "PUT"
        ? { ok: true }
        : { ok: true, headers: { get: () => "true" }, json: async () => structuredClone(testData) },
    )));
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Open Modern Villa" }));
    await user.click(screen.getByRole("button", { name: "Settings" }));

    await waitFor(() => expect(screen.getByLabelText("Rent split method")).toHaveValue("custom"));
    expect(screen.getByLabelText("Long Phan")).toHaveValue("1,200");
    expect(screen.getByLabelText("Alex Morgan")).toHaveValue("800");
    expect(screen.getByLabelText("Sam Kim")).toHaveValue("400");
  });

  it("calculates each resident's monthly total from configured rent and bill splits", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Open Modern Villa" }));
    expect(screen.queryByRole("heading", { name: "Each resident’s monthly share" })).not.toBeInTheDocument();
    expect(screen.getAllByText("$2,770.15").length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: "Report" }));

    const breakdown = screen.getByRole("heading", { name: "Each resident’s monthly share" }).closest(".resident-totals-panel")!;
    expect(breakdown).toHaveTextContent("Long Phan");
    expect(breakdown).toHaveTextContent("$927.58");
    expect(breakdown).toHaveTextContent("Alex Morgan");
    expect(breakdown).toHaveTextContent("$927.57");
    expect(breakdown).toHaveTextContent("Sam Kim");
    expect(breakdown).toHaveTextContent("$915.00");
    expect(breakdown).toHaveTextContent("Monthly rent");
  });

  it("removes a bill from the household when its adjacent X action is confirmed", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Open Modern Villa" }));
    await user.click(screen.getByRole("button", { name: "Monthly Bills" }));
    await user.click(screen.getByRole("button", { name: "Remove bill: Electricity bill" }));

    expect(screen.getByRole("dialog", { name: "Remove this bill?" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Remove bill" }));
    expect(screen.queryByRole("button", { name: "Mark paid: Electricity bill" })).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("household-expense-data") || "{}").expenses.some((expense: { id: string }) => expense.id === "power")).toBe(false);
    await user.click(screen.getByRole("button", { name: "Report" }));
    expect(screen.queryByText("Electricity bill")).not.toBeInTheDocument();
  });

  it("copies a formatted report containing all resident bill shares", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Open Modern Villa" }));
    await user.click(screen.getByRole("button", { name: "Report" }));
    await user.click(screen.getByRole("button", { name: "Copy report" }));

    expect(writeText).toHaveBeenCalledOnce();
    const copiedReport = writeText.mock.calls[0][0];
    expect(copiedReport).toContain("English — Resident report — Modern Villa");
    expect(copiedReport).toContain("Tiếng Việt — Báo cáo cư dân — Modern Villa");
    expect(copiedReport).toContain("Tiền điện");
    expect(copiedReport).toContain("Long Phan: $927.58");
    expect(copiedReport).toContain("  Electricity bill: $45.34");
    expect(copiedReport).toContain("Alex Morgan:");
    expect(copiedReport).toContain("Sam Kim:");
    expect(screen.getByRole("status")).toHaveTextContent("Resident report copied.");
  });

  it("replaces placeholder settings with only the currency preference and adds the sidebar cat", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Open Modern Villa" }));
    expect(screen.getByRole("img", { name: "An orange cat lying on the manager profile card" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Long Phan profile" })).toHaveAttribute("src", expect.stringContaining("manager-avatar"));
    await user.click(screen.getByRole("button", { name: "Settings" }));
    expect(screen.queryByText("Monthly bill reminders")).not.toBeInTheDocument();
    expect(screen.queryByText("Payment notifications")).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Default currency" })).toBeInTheDocument();
  });

  it("does not offer Rent as a bill category because configured rent is included automatically", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Open Modern Villa" }));
    await user.click(screen.getByRole("button", { name: "Add bill" }));

    expect(screen.getByRole("dialog", { name: "Add a monthly bill" })).toHaveClass("bill-modal");
    const categoryOptions = Array.from(screen.getByLabelText("Category").querySelectorAll("option"), (option) => option.textContent);
    expect(categoryOptions).not.toContain("Rent");
  });

  it("limits the saved display currency to USD and VND", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Open Modern Villa" }));
    await user.click(screen.getByRole("button", { name: "Settings" }));
    const currencySelect = screen.getByRole("combobox", { name: "Default currency" });
    expect(currencySelect.querySelectorAll("option")).toHaveLength(2);
    await user.selectOptions(currencySelect, "VND");
    await user.click(screen.getByRole("button", { name: "Dashboard" }));

    expect(screen.getAllByText((content) => content.includes("VND") && content.includes("2,400")).length).toBeGreaterThan(0);
    expect(localStorage.getItem("household-currency")).toBe("VND");
  });

  it("removes month pickers and allows changing theme from the house workspace", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Open Modern Villa" }));
    expect(screen.queryByLabelText("Billing month")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Switch to light theme" }));
    expect(document.querySelector(".manager-app")).not.toHaveClass("dark");
    expect(localStorage.getItem("household-theme")).toBe("light");

    await user.click(screen.getByRole("button", { name: "Add bill" }));
    expect(screen.queryByLabelText("Billing month")).not.toBeInTheDocument();
    expect(document.querySelector('input[type="month"]')).toBeNull();
  });

  it("keeps bill payment status actions on the monthly bills page", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Open Modern Villa" }));
    await user.click(screen.getByRole("button", { name: "Monthly Bills" }));
    await user.click(screen.getByRole("button", { name: "Mark paid: Electricity bill" }));

    expect(screen.getByRole("button", { name: "Mark unpaid: Electricity bill" })).toHaveTextContent("Paid");
  });

  it("keeps resident management under house configuration", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Open Modern Villa" }));
    await user.click(screen.getByRole("button", { name: "Settings" }));
    await user.click(screen.getByRole("button", { name: /Add resident/ }));
    await user.type(screen.getByLabelText("Resident name"), "Taylor Reed");
    await user.click(screen.getByRole("button", { name: "Add resident" }));

    expect(screen.getByText("Taylor Reed")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Remove Alex Morgan" }));
    expect(screen.queryByText("Alex Morgan")).not.toBeInTheDocument();
  });

  it("starts with no sample homes and lets the user create their first home", async () => {
    const user = userEvent.setup();
    localStorage.setItem("household-expense-data", JSON.stringify(emptyData));
    render(<App />);

    expect(screen.getByRole("heading", { name: "Welcome home." })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Next house" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add a home" }));
    await user.type(screen.getByLabelText("Home name"), "First Home");
    await user.click(screen.getByRole("button", { name: "Create home" }));

    expect(screen.getByRole("button", { name: "Open First Home" })).toBeInTheDocument();
  });

  it("adds a weighted bill with a new amount for the selected month", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Open Modern Villa" }));
    await user.click(screen.getByRole("button", { name: "Monthly Bills" }));
    await user.click(screen.getByRole("button", { name: "Add bill" }));

    await user.type(screen.getByLabelText("Expense name"), "December power");
    const amountInput = screen.getByLabelText("Amount");
    await user.type(amountInput, "1428.80");
    expect(amountInput).toHaveValue("1,428.80");
    await user.selectOptions(screen.getByLabelText("Category"), "Electricity");
    await user.selectOptions(screen.getByLabelText("Split method"), "weighted");
    await user.click(screen.getByRole("button", { name: "Save bill" }));

    expect(screen.getAllByText("December power").length).toBeGreaterThan(0);
    expect(screen.getByText("$4,198.95")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("household-expense-data") || "{}").expenses).toHaveLength(7);
  });

  it("calculates the bill amount automatically from custom resident shares", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Open Modern Villa" }));
    await user.click(screen.getByRole("button", { name: "Add bill" }));
    await user.type(screen.getByLabelText("Expense name"), "Custom utilities");
    await user.selectOptions(screen.getByLabelText("Split method"), "custom");

    const amountInput = screen.getByLabelText("Amount");
    expect(amountInput).toHaveAttribute("readonly");
    await user.type(screen.getByLabelText("Long Phan"), "45");
    await user.type(screen.getByLabelText("Alex Morgan"), "35");
    await user.type(screen.getByLabelText("Sam Kim"), "20");

    expect(amountInput).toHaveValue("100.00");
    await user.click(screen.getByRole("button", { name: "Save bill" }));

    const addedExpense = JSON.parse(localStorage.getItem("household-expense-data") || "{}").expenses.find((expense: { name: string }) => expense.name === "Custom utilities");
    expect(addedExpense.amount).toBe(100);
    expect(addedExpense.custom).toEqual({ jordan: 45, alex: 35, sam: 20 });
  });

  it("suggests an expense name from its category without replacing a custom name", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Open Modern Villa" }));
    await user.click(screen.getByRole("button", { name: "Add bill" }));
    const nameInput = screen.getByLabelText("Expense name");
    const categorySelect = screen.getByLabelText("Category");

    await user.selectOptions(categorySelect, "Electricity");
    expect(nameInput).toHaveValue("Electricity bill");
    await user.selectOptions(categorySelect, "Water");
    expect(nameInput).toHaveValue("Water bill");

    await user.clear(nameInput);
    await user.type(nameInput, "Shared water");
    await user.selectOptions(categorySelect, "Wi-Fi");
    expect(nameInput).toHaveValue("Shared water");
  });

  it("preserves legacy browser data when the Java store is first initialized", async () => {
    localStorage.setItem("household-expense-data", JSON.stringify({
      houses: [{ id: 7, name: "Maple House", address: "", rent: 0, residents: [{ name: "Jordan Davis", weight: 1 }] }],
      expenses: [{ id: 9, name: "Service", category: "Service Fee", amount: 12, month: "2026-12", method: "custom", paid: false }],
      activity: [],
    }));
    const request = vi.fn().mockImplementation((_url: string, options?: RequestInit) => Promise.resolve(
      options?.method === "PUT"
        ? { ok: true }
        : { ok: true, headers: { get: () => "false" }, json: async () => structuredClone(emptyData) },
    ));
    vi.stubGlobal("fetch", request);

    render(<App />);

    await waitFor(() => expect(request).toHaveBeenCalledWith("/api/household", expect.objectContaining({ method: "PUT" })));
    const [, options] = request.mock.calls.find(([, config]) => config?.method === "PUT") || [];
    const saved = JSON.parse(options.body);
    expect(saved.houses[0].name).toBe("Maple House");
    expect(saved.houses[0].residents[0].id).toBe("0-0");
    expect(saved.expenses[0].custom["0-0"]).toBe(12);
  });
});
