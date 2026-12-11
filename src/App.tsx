import { useEffect, useMemo, useState, type FormEvent } from "react";
import managerAvatar from "./assets/manager-avatar.png";
import { Icon } from "./components/Icon";
import { CatNapIllustration, HouseIllustration } from "./components/Illustrations";
import { NumberInput } from "./components/NumberInput";
import {
  allocateAmount,
  breakdownCategories,
  calculateCustomShares,
  calculateExpenseShares,
  categories,
  colors,
  CURRENT_MONTH,
  emptyData,
  expenseNameSuggestions,
  formatMonth,
  formatMoney,
  formatVietnameseMonth,
  parseNumericInput,
  readData,
  STORAGE_KEY,
  translateExpenseName,
  WORKSPACE_OPEN_KEY,
  WORKSPACE_PAGE_KEY,
} from "./domain/household";
import type { AppDialogState, Currency, Expense, House, Page, PersistedData, Theme } from "./domain/household";

export { emptyData };

const MANAGER_AVATAR = managerAvatar;

function ActionDialog({
  title,
  description,
  confirmLabel,
  inputLabel,
  initialValue = "",
  onClose,
  onConfirm,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  inputLabel?: string;
  initialValue?: string;
  onClose: () => void;
  onConfirm: (value?: string) => void;
}) {
  const [value, setValue] = useState(initialValue);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onConfirm(inputLabel ? value.trim() : undefined);
    onClose();
  }
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal-card compact-modal" role="dialog" aria-modal="true" aria-labelledby="action-dialog-title">
        <div className="modal-heading"><div><h2 id="action-dialog-title">{title}</h2><p>{description}</p></div><button className="close-button" type="button" onClick={onClose} aria-label="Close dialog">×</button></div>
        <form className="modal-form" onSubmit={submit}>
          {inputLabel && <label className="field">{inputLabel}<input autoFocus required value={value} onChange={(event) => setValue(event.target.value)} /></label>}
          <div className="modal-actions"><button type="button" className="button" onClick={onClose}>Cancel</button><button className={`button ${inputLabel ? "primary-button" : "danger-button"}`} type="submit">{confirmLabel}</button></div>
        </form>
      </section>
    </div>
  );
}

function HouseSelector({
  house,
  activeIndex,
  count,
  showingAddHome,
  onStep,
  onSelect,
  onAddHome,
  onEdit,
  onRemove,
  theme,
  onTheme,
  transitionDirection,
  apiUnavailable,
}: {
  house: House | null;
  activeIndex: number;
  count: number;
  showingAddHome: boolean;
  onStep: (offset: number) => void;
  onSelect: () => void;
  onAddHome: () => void;
  onEdit: () => void;
  onRemove: () => void;
  theme: Theme;
  onTheme: () => void;
  transitionDirection: "previous" | "next";
  apiUnavailable: boolean;
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const pageIndex = showingAddHome ? count : activeIndex;
  const pageCount = count + 1;
  return (
    <main className={`property-page ${theme}`}>
      <header className="profile-bar">
        <button className="theme-toggle" onClick={onTheme} aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}><Icon name={theme === "light" ? "moon" : "sun"} size={19} /></button>
        <button className="profile-trigger" onClick={() => setProfileOpen(!profileOpen)} aria-expanded={profileOpen}>
          <img className="profile-avatar" src={MANAGER_AVATAR} alt="Long Phan profile" /><span className="profile-label">Long Phan</span><Icon name="chevron" size={14} />
        </button>
        {profileOpen && <div className="profile-menu"><strong>Long Phan</strong><span>Household manager</span></div>}
      </header>
      <section className="selection-content">
        <div className="selection-kicker"><span className="kicker-line" />YOUR PROPERTIES<span className="kicker-line" /></div>
        <h1 className="selection-title">{house ? "A place for everything." : "Welcome home."}</h1>
        <p className="selection-subtitle">{house ? "Choose a home to see how it's doing." : "Add a home to get started."}</p>
        <div className="showcase">
          {count > 0 && <button className="carousel-arrow arrow-left" onClick={() => onStep(-1)} aria-label="Previous house"><Icon name="left" size={23} /></button>}
          <div className="showcase-scene">
            <div className="scene-glow" />
            {showingAddHome || !house
              ? <button className={`add-home-slide slide-${transitionDirection}`} onClick={onAddHome} aria-label="Add a home"><span className="add-home-mark"><Icon name="plus" size={35} /></span><strong>{count ? "Add another home" : "Add your first home"}</strong><small>Click to set up a new home</small></button>
              : <button key={house.id} className={`house-model-button slide-${transitionDirection}`} onClick={onSelect} aria-label={`Open ${house.name}`}><HouseIllustration /></button>}
          </div>
          {count > 0 && <button className="carousel-arrow arrow-right" onClick={() => onStep(1)} aria-label="Next house"><Icon name="right" size={23} /></button>}
        </div>
        {showingAddHome || !house
          ? <div className="house-name-pill add-home-pill"><span className="pill-house-icon"><Icon name="plus" size={21} /></span><strong>Add a home</strong></div>
          : <div className="house-name-pill"><span className="pill-house-icon"><Icon name="home" size={21} /></span><button className="house-name-button" onClick={onSelect} aria-label={`Open home details for ${house.name}`}>{house.name}</button><button className="pill-edit-button" onClick={onEdit} aria-label={`Edit ${house.name}`}><Icon name="edit" size={16} /></button><button className="pill-remove-button" onClick={onRemove} aria-label={`Remove ${house.name}`} title="Remove home">×</button></div>}
        {count > 0 && <div className="pagination" aria-label={`${showingAddHome ? "Add a home" : `House ${activeIndex + 1}`} (${pageIndex + 1} of ${pageCount})`}>
          {Array.from({ length: pageCount }, (_, index) => <button key={index} className={index === pageIndex ? "active" : ""} onClick={() => onStep(index - pageIndex)} aria-label={index === count ? "Show add home" : `Show house ${index + 1}`} aria-current={index === pageIndex ? "true" : undefined} />)}
        </div>}
        {apiUnavailable && <p className="api-warning" role="status">Java service unavailable. Changes are saved in this browser only.</p>}
      </section>
      <footer className="selection-footer"><span>HOUSEHOLD</span><span>Made for living well.</span></footer>
    </main>
  );
}

function ExpenseDialog({
  house,
  onClose,
  onSave,
}: {
  house: House;
  onClose: () => void;
  onSave: (expense: Expense) => void;
}) {
  const [method, setMethod] = useState<Expense["method"]>("equal");
  const [amountValue, setAmountValue] = useState("");
  const [customValues, setCustomValues] = useState<Record<string, string>>({});
  const [category, setCategory] = useState(categories[0]);
  const [expenseName, setExpenseName] = useState("");
  const [nameEdited, setNameEdited] = useState(false);
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const amount = parseNumericInput(form.get("amount"));
    const name = String(form.get("name") || "").trim();
    if (!name || !(amount > 0)) { setError("Enter a name and a positive amount."); return; }
    const expense: Expense = {
      id: crypto.randomUUID(),
      houseId: house.id,
      name,
      category: String(form.get("category")),
      amount,
      month: CURRENT_MONTH,
      method,
      paid: false,
    };
    if (method === "weighted") {
      expense.weights = Object.fromEntries(house.residents.map((person) => [person.id, parseNumericInput(form.get(`weight-${person.id}`))]));
      if (Object.values(expense.weights).some((weight) => weight <= 0)) { setError("Every resident's weight must be greater than zero."); return; }
    }
    if (method === "custom") {
      expense.custom = Object.fromEntries(house.residents.map((person) => [person.id, parseNumericInput(form.get(`custom-${person.id}`))]));
      const total = Object.values(expense.custom).reduce((sum, part) => sum + Math.round(part * 100), 0) / 100;
      if (Math.round(total * 100) !== Math.round(amount * 100)) { setError("Custom amounts must add up to the bill total."); return; }
    }
    onSave(expense);
  }
  return (
    <div className="modal-backdrop bill-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal-card bill-modal" role="dialog" aria-modal="true" aria-labelledby="expense-modal-title">
        <div className="modal-heading"><div><h2 id="expense-modal-title">Add a monthly bill</h2><p>Enter the bill amount and choose how to split it.</p></div><button className="close-button" onClick={onClose} aria-label="Close dialog">×</button></div>
        <form className="modal-form" onSubmit={submit}>
          <label className="field full">Expense name<input name="name" value={expenseName} onChange={(event) => {
            setExpenseName(event.target.value);
            setNameEdited(true);
          }} placeholder="e.g. Electricity" required /></label>
          <div className="form-row"><label className="field">Amount<NumberInput name="amount" value={amountValue} onChange={setAmountValue} placeholder="0.00" readOnly={method === "custom"} required /></label><label className="field">Category<select name="category" value={category} onChange={(event) => {
            const nextCategory = event.target.value;
            setCategory(nextCategory);
            if (!nameEdited || !expenseName.trim()) {
              setExpenseName(expenseNameSuggestions[nextCategory]);
              setNameEdited(false);
            }
          }}>{categories.map((item) => <option key={item}>{item}</option>)}</select></label></div>
          <label className="field">Split method<select value={method} onChange={(event) => setMethod(event.target.value as Expense["method"])}><option value="equal">Equal split</option><option value="weighted">Weighted split</option><option value="custom">Custom split</option></select></label>
          {method === "weighted" && <div className="split-editor">
            {house.residents.map((person) => <label className="field" key={`weighted-${person.id}`}>{person.name} (weight)<NumberInput name={`weight-${person.id}`} defaultValue={person.weight} required /></label>)}
          </div>}
          {method === "custom" && <div className="split-editor">
            {house.residents.map((person) => <label className="field" key={`custom-${person.id}`}>{person.name}<NumberInput name={`custom-${person.id}`} value={customValues[person.id] ?? ""} onChange={(value) => {
              const nextValues = { ...customValues, [person.id]: value };
              setCustomValues(nextValues);
              const totalCents = Object.values(nextValues).reduce((sum, share) => sum + Math.round(parseNumericInput(share) * 100), 0);
              setAmountValue((totalCents / 100).toFixed(2));
            }} required /></label>)}
          </div>}
          {error && <p className="form-error" role="alert">{error}</p>}
          <p className="form-hint">{method === "custom" ? "The bill total is calculated automatically from the resident amounts." : method === "weighted" ? "Each resident's share is proportional to their weight." : "The bill is divided equally among residents."}</p>
          <div className="modal-actions"><button type="button" className="button" onClick={onClose}>Cancel</button><button type="submit" className="button primary-button">Save bill</button></div>
        </form>
      </section>
    </div>
  );
}

function HouseDialog({ onClose, onSave }: { onClose: () => void; onSave: (name: string, address: string) => void }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") || "").trim();
    if (name) onSave(name, String(form.get("address") || "").trim());
  }
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal-card compact-modal" role="dialog" aria-modal="true" aria-labelledby="house-modal-title">
        <div className="modal-heading"><div><h2 id="house-modal-title">Add a home</h2><p>Set up a household to track shared bills.</p></div><button className="close-button" onClick={onClose} aria-label="Close dialog">×</button></div>
        <form className="modal-form" onSubmit={submit}><label className="field">Home name<input name="name" placeholder="e.g. Maple House" required autoFocus /></label><label className="field">Address (optional)<input name="address" placeholder="Street, city" /></label><div className="modal-actions"><button type="button" className="button" onClick={onClose}>Cancel</button><button className="button primary-button" type="submit">Create home</button></div></form>
      </section>
    </div>
  );
}

function HouseConfiguration({
  house,
  currency,
  onSave,
  onRequestAddResident,
  onRemoveResident,
}: {
  house: House;
  currency: Currency;
  onSave: (rent: number, method: House["rentMethod"], shares?: Record<string, number>) => void;
  onRequestAddResident: () => void;
  onRemoveResident: (residentId: string) => void;
}) {
  const [rent, setRent] = useState(String(house.rent));
  const [rentMethod, setRentMethod] = useState<House["rentMethod"]>(house.rentMethod === "custom" ? "custom" : "equal");
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const amount = parseNumericInput(rent);
    if (!Number.isFinite(amount) || amount < 0) {
      setError("Enter a valid monthly rent amount.");
      return;
    }
    let rentShares: Record<string, number> | undefined;
    if (rentMethod === "custom") {
      rentShares = Object.fromEntries(house.residents.map((resident) => [
        resident.id,
        parseNumericInput(form.get(`rent-share-${resident.id}`)),
      ]));
      const shares = Object.values(rentShares);
      if (shares.some((share) => !Number.isFinite(share) || share < 0)) {
        setError("Each resident's rent share must be zero or more.");
        return;
      }
      const shareTotal = shares.reduce((sum, share) => sum + share, 0);
      if (Math.round(shareTotal * 100) !== Math.round(amount * 100)) {
        setError("Custom rent shares must add up exactly to the monthly rent.");
        return;
      }
    }
    onSave(amount, rentMethod, rentShares);
    setError("");
  }

  return (
    <section className="panel settings-panel house-configuration">
      <div className="panel-header"><div><h2>House configuration</h2><p>Set the monthly rent for {house.name}.</p></div></div>
      <form onSubmit={submit}>
        <label className="field">Monthly rent amount ({currency})
          <NumberInput aria-label="Monthly rent amount" value={rent} onChange={setRent} />
        </label>
        <label className="field">Rent split method
          <select aria-label="Rent split method" value={rentMethod} onChange={(event) => setRentMethod(event.target.value as House["rentMethod"])}>
            <option value="equal">Split evenly</option>
            <option value="custom">Custom split</option>
          </select>
        </label>
        {rentMethod === "custom" && <>
          <div className="split-editor">{house.residents.map((resident) => <label className="field" key={`rent-${resident.id}`}>{resident.name}
            <NumberInput name={`rent-share-${resident.id}`} defaultValue={house.rentShares?.[resident.id] ?? ""} placeholder="0.00" required />
          </label>)}</div>
          <p className="form-hint">Custom rent shares must add up exactly to the monthly rent.</p>
        </>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-actions"><button className="button primary-button" type="submit">Save house configuration</button></div>
      </form>
      <div className="panel-subheading"><h2>Residents</h2><p>Manage the people who share this home.</p></div>
      <div className="resident-list">{house.residents.map((resident) => <div className="resident-row" key={resident.id}>
        <span className="resident-avatar">{resident.name.split(" ").map((part) => part[0]).join("").slice(0, 2)}</span>
        <span>{resident.name}</span><small>Weight {resident.weight}</small>
        <button aria-label={`Remove ${resident.name}`} onClick={() => onRemoveResident(resident.id)}>×</button>
      </div>)}</div>
      <button className="link-button" onClick={onRequestAddResident}>＋ Add resident</button>
    </section>
  );
}

function App() {
  const [data, setData] = useState<PersistedData>(readData);
  const [selectedId, setSelectedId] = useState(() => localStorage.getItem("household-selected-house") || "");
  const [currency, setCurrency] = useState<Currency>(() => localStorage.getItem("household-currency") === "VND" ? "VND" : "USD");
  const [theme, setTheme] = useState<Theme>(() => localStorage.getItem("household-theme") === "light" ? "light" : "dark");
  const [page, setPage] = useState<Page>(() => {
    const savedPage = localStorage.getItem(WORKSPACE_PAGE_KEY);
    return savedPage === "bills" || savedPage === "report" || savedPage === "settings" ? savedPage : "dashboard";
  });
  const [entered, setEntered] = useState(() => localStorage.getItem(WORKSPACE_OPEN_KEY) === "true");
  const [showingAddHome, setShowingAddHome] = useState(() => data.houses.length === 0);
  const [transitionDirection, setTransitionDirection] = useState<"previous" | "next">("next");
  const [showExpense, setShowExpense] = useState(false);
  const [showHouse, setShowHouse] = useState(false);
  const [dialog, setDialog] = useState<AppDialogState | null>(null);
  const [notice, setNotice] = useState("");
  const [apiStatus, setApiStatus] = useState<"loading" | "connected" | "unavailable">("loading");
  const currentHouse = data.houses.find((house) => house.id === selectedId) || data.houses[0];
  const activeIndex = Math.max(0, data.houses.findIndex((house) => house.id === currentHouse?.id));
  const monthExpenses = useMemo(() => data.expenses.filter((expense) => expense.houseId === currentHouse?.id && expense.month === CURRENT_MONTH && expense.category !== "Rent"), [data.expenses, currentHouse?.id]);
  const total = monthExpenses.reduce((sum, expense) => sum + expense.amount, 0) + (currentHouse?.rent || 0);
  const residentMonthlyShares = useMemo(() => {
    if (!currentHouse) return [];
    const residents = currentHouse.residents.map((resident) => ({
      resident,
      totalUnits: 0,
      items: [] as { name: string; category: string; units: number }[],
    }));
    const precision = currency === "VND" ? 0 : 2;
    const rentShares = currentHouse.rentMethod === "custom" && currentHouse.rentShares
      ? calculateCustomShares(currentHouse.rent, currentHouse.rentShares, currentHouse.residents, precision)
      : allocateAmount(currentHouse.rent, residents.map(() => 1), precision);
    residents.forEach((share, index) => {
      share.totalUnits += rentShares[index] || 0;
      if (currentHouse.rent > 0) share.items.push({ name: "Monthly rent", category: "Rent", units: rentShares[index] || 0 });
    });
    monthExpenses.forEach((expense) => {
      const shares = calculateExpenseShares(expense, currentHouse.residents, currency);
      residents.forEach((share, index) => {
        const units = shares[index] || 0;
        share.totalUnits += units;
        share.items.push({ name: expense.name, category: expense.category, units });
      });
    });
    return residents;
  }, [currentHouse, monthExpenses, currency]);
  const houseActivity = data.activity.filter((activity) => activity.houseId === currentHouse?.id);
  const formatCurrency = (value: number) => formatMoney(value, currency);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    localStorage.setItem("household-selected-house", selectedId);
  }, [data, selectedId]);

  useEffect(() => {
    localStorage.setItem("household-currency", currency);
  }, [currency]);

  useEffect(() => {
    localStorage.setItem("household-theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(WORKSPACE_OPEN_KEY, String(entered));
  }, [entered]);

  useEffect(() => {
    localStorage.setItem(WORKSPACE_PAGE_KEY, page);
  }, [page]);

  useEffect(() => {
    if (!data.houses.some((house) => house.id === selectedId) && data.houses[0]) {
      setSelectedId(data.houses[0].id);
    }
  }, [data.houses, selectedId]);

  useEffect(() => {
    let active = true;
    fetch("/api/household")
      .then(async (response) => {
        if (!response.ok) throw new Error(`Household API returned ${response.status}.`);
        const serverData: unknown = await response.json();
        if (
          typeof serverData !== "object" ||
          serverData === null ||
          !("houses" in serverData) ||
          !Array.isArray(serverData.houses) ||
          !("expenses" in serverData) ||
          !Array.isArray(serverData.expenses) ||
          !("activity" in serverData) ||
          !Array.isArray(serverData.activity)
        ) {
          throw new Error("Household API returned invalid data.");
        }
        const backendInitialized = response.headers.get("X-Household-Initialized") !== "false";
        const hasBrowserData = localStorage.getItem(STORAGE_KEY) !== null;
        if (active) {
          if (backendInitialized || !hasBrowserData) {
            const household = serverData as PersistedData;
            const normalizedHousehold = {
              ...household,
              houses: household.houses.map((house) => {
                const browserHouse = data.houses.find((item) => item.id === house.id);
                return {
                  ...house,
                  rentMethod: house.rentMethod ?? browserHouse?.rentMethod ?? "equal",
                  rentShares: house.rentShares ?? browserHouse?.rentShares,
                };
              }),
            };
            setData(normalizedHousehold);
            setShowingAddHome(normalizedHousehold.houses.length === 0);
          }
          setApiStatus("connected");
        }
      })
      .catch((error: unknown) => {
        console.error("Could not load household data from the Java API.", error);
        if (active) setApiStatus("unavailable");
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (apiStatus !== "connected") return;
    const controller = new AbortController();
    fetch("/api/household", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error(`Household API returned ${response.status}.`);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        console.error("Could not save household data to the Java API.", error);
        setApiStatus("unavailable");
        setNotice("Java service unavailable. This change is saved in this browser only.");
      });
    return () => controller.abort();
  }, [data, apiStatus]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 2600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function moveHouse(offset: number) {
    if (!data.houses.length) return;
    const pageCount = data.houses.length + 1;
    const currentPage = showingAddHome ? data.houses.length : activeIndex;
    const next = (currentPage + offset + pageCount) % pageCount;
    setTransitionDirection(offset < 0 ? "previous" : "next");
    setShowingAddHome(next === data.houses.length);
    if (next < data.houses.length) setSelectedId(data.houses[next].id);
  }

  function addExpense(expense: Expense) {
    setData((current) => ({ ...current, expenses: [...current.expenses, expense], activity: [{ id: crypto.randomUUID(), houseId: expense.houseId, name: "You", detail: `added a new ${expense.name}`, amount: expense.amount, time: "Just now" }, ...current.activity] }));
    setShowExpense(false);
    setNotice("Bill added successfully.");
  }

  function removeExpense(expense: Expense) {
    setDialog({
      title: "Remove this bill?",
      description: `Remove "${expense.name}"? This cannot be undone.`,
      confirmLabel: "Remove bill",
      onConfirm: () => {
        setData((current) => ({ ...current, expenses: current.expenses.filter((item) => item.id !== expense.id) }));
        setNotice("Bill removed.");
      },
    });
  }

  function addHouse(name: string, address: string) {
    const house: House = { id: crypto.randomUUID(), name, address, rent: 0, rentMethod: "equal", residents: [] };
    setData((current) => ({ ...current, houses: [...current.houses, house] }));
    setSelectedId(house.id);
    setShowingAddHome(false);
    setShowHouse(false);
    setNotice(`${name} added.`);
  }

  function editHouse() {
    if (!currentHouse) return;
    setDialog({
      title: "Rename home",
      description: "Choose a name for this home.",
      confirmLabel: "Save name",
      inputLabel: "Home name",
      initialValue: currentHouse.name,
      onConfirm: (name) => {
        if (!name) return;
        setData((current) => ({ ...current, houses: current.houses.map((house) => house.id === currentHouse.id ? { ...house, name } : house) }));
        setNotice("Home name updated.");
      },
    });
  }

  function removeHouse() {
    if (!currentHouse) return;
    setDialog({
      title: "Remove this home?",
      description: `Remove "${currentHouse.name}" and all its bills and activity? This cannot be undone.`,
      confirmLabel: "Remove home",
      onConfirm: () => {
        const remainingHouses = data.houses.filter((house) => house.id !== currentHouse.id);
        setData((current) => ({
          ...current,
          houses: current.houses.filter((house) => house.id !== currentHouse.id),
          expenses: current.expenses.filter((expense) => expense.houseId !== currentHouse.id),
          activity: current.activity.filter((activity) => activity.houseId !== currentHouse.id),
        }));
        setSelectedId(remainingHouses[Math.min(activeIndex, remainingHouses.length - 1)]?.id || "");
        setShowingAddHome(remainingHouses.length === 0);
        setTransitionDirection("next");
      },
    });
  }

  function requestAddResident() {
    if (!currentHouse) return;
    setDialog({
      title: "Add resident",
      description: `Add someone to ${currentHouse.name}.`,
      confirmLabel: "Add resident",
      inputLabel: "Resident name",
      onConfirm: (name) => {
        if (!name) return;
        setData((current) => ({ ...current, houses: current.houses.map((house) => house.id === currentHouse.id ? { ...house, residents: [...house.residents, { id: crypto.randomUUID(), name, weight: 1 }] } : house) }));
        setNotice("Resident added.");
      },
    });
  }

  function togglePaid(expenseId: string) {
    setData((current) => ({ ...current, expenses: current.expenses.map((expense) => expense.id === expenseId ? { ...expense, paid: !expense.paid } : expense) }));
    setNotice("Payment status updated.");
  }

  if (!entered) {
    return <>
      <HouseSelector house={currentHouse ?? null} activeIndex={activeIndex} count={data.houses.length} showingAddHome={showingAddHome} onStep={moveHouse} onSelect={() => {
        if (!currentHouse) return;
        setShowingAddHome(false);
        setEntered(true);
        setPage("dashboard");
      }} onAddHome={() => setShowHouse(true)} onEdit={editHouse} onRemove={removeHouse} theme={theme} onTheme={() => setTheme((current) => current === "dark" ? "light" : "dark")} transitionDirection={transitionDirection} apiUnavailable={apiStatus === "unavailable"} />
      {showHouse && <HouseDialog onClose={() => setShowHouse(false)} onSave={addHouse} />}
      {dialog && <ActionDialog {...dialog} onClose={() => setDialog(null)} />}
    </>;
  }

  const nav: { id: Page; label: string; icon: string }[] = [
    { id: "dashboard", label: "Dashboard", icon: "dashboard" },
    { id: "bills", label: "Monthly Bills", icon: "bills" },
    { id: "report", label: "Report", icon: "chart" },
    { id: "settings", label: "Settings", icon: "settings" },
  ];
  const pageNames: Record<Page, string> = { dashboard: "Dashboard", bills: "Monthly Bills", report: "Report", settings: "Settings" };

  function residentTotalsPanel() {
    const scale = currency === "VND" ? 1 : 100;
    return <section className="panel resident-totals-panel">
      <div className="panel-header"><div><h2>Each resident’s monthly share</h2><p>Rent and bills use their selected split methods.</p></div><span className="panel-period">{formatMonth(CURRENT_MONTH)}</span></div>
      {residentMonthlyShares.length
        ? <div className="resident-totals-grid">{residentMonthlyShares.map(({ resident, totalUnits, items }) => <article className="resident-total-card" key={resident.id}>
          <div className="resident-total-heading"><strong>{resident.name}</strong><b>{formatCurrency(totalUnits / scale)}</b></div>
          <div className="resident-share-list">{items.map((item, index) => <div className="resident-share-row" key={`${resident.id}-${item.name}-${index}`}><span>{item.name}</span><span>{formatCurrency(item.units / scale)}</span></div>)}</div>
        </article>)}</div>
        : <p className="resident-totals-empty">Add residents in Settings to calculate each person’s share.</p>}
    </section>;
  }

  async function copyResidentReport() {
    const scale = currency === "VND" ? 1 : 100;
    const houseName = currentHouse?.name || "Household";
    const englishLines = [
      `English — Resident report — ${houseName} — ${formatMonth(CURRENT_MONTH)}`,
      ...residentMonthlyShares.flatMap(({ resident, totalUnits, items }) => [
        `${resident.name}: ${formatCurrency(totalUnits / scale)}`,
        ...items.map((item) => `  ${item.name}: ${formatCurrency(item.units / scale)}`),
      ]),
    ];
    const vietnameseLines = [
      `Tiếng Việt — Báo cáo cư dân — ${houseName} — ${formatVietnameseMonth(CURRENT_MONTH)}`,
      ...residentMonthlyShares.flatMap(({ resident, totalUnits, items }) => [
        `${resident.name}: ${formatCurrency(totalUnits / scale)}`,
        ...items.map((item) => `  ${translateExpenseName(item.name, item.category)}: ${formatCurrency(item.units / scale)}`),
      ]),
    ];
    try {
      await navigator.clipboard.writeText([...englishLines, "", ...vietnameseLines].join("\n"));
      setNotice("Resident report copied.");
    } catch (error) {
      console.error("Could not copy the resident report.", error);
      setNotice("Could not copy the report. Check clipboard permissions and try again.");
    }
  }

  function expenseTable(expenses: Expense[], showPeriod = true) {
    if (!expenses.length) return <tr><td className="empty-table" colSpan={showPeriod ? 6 : 5}>No bills for this period yet. Add one to get started.</td></tr>;
    return expenses.map((expense) => <tr key={expense.id}>
      <td><div className="expense-cell"><span className="expense-title"><span className="expense-symbol" style={{ color: colors[expense.category] }}>{expense.category === "Rent" ? "⌂" : expense.category === "Electricity" ? "ϟ" : expense.category === "Water" ? "◉" : "◇"}</span>{expense.name}</span><button className="delete-bill-button" onClick={() => removeExpense(expense)} aria-label={`Remove bill: ${expense.name}`} title="Remove bill">×</button></div></td>
      <td>{expense.category}</td>{showPeriod && <td>{formatMonth(expense.month)}</td>}<td>{expense.method[0].toUpperCase() + expense.method.slice(1)} split</td><td className="cell-amount">{formatCurrency(expense.amount)}</td>
      <td><button className="status-toggle" onClick={() => togglePaid(expense.id)} aria-label={`${expense.paid ? "Mark unpaid" : "Mark paid"}: ${expense.name}`}><span className={`status ${expense.paid ? "paid" : "pending"}`}>{expense.paid ? "Paid" : "Pending"}</span></button></td>
    </tr>);
  }

  function pageContent() {
    if (page === "dashboard") return <>
      <div className="page-heading"><div><h1>Welcome home !</h1><p>Here’s what’s happening at your home.</p></div><button className="button primary-button" onClick={() => setShowExpense(true)}><Icon name="plus" size={15} />Add bill</button></div>
      <section className="metric-grid three-metrics">
        <Metric title="Total expenses" value={formatCurrency(total)} foot={`${monthExpenses.length} bills this month`} icon="chart" />
        <Metric title="Monthly rent" value={formatCurrency(currentHouse?.rent || 0)} foot={`For ${currentHouse?.name}`} icon="home" />
        <Metric title="Residents" value={String(currentHouse?.residents.length || 0)} foot="In this home" icon="users" />
      </section>
      <section className="dashboard-panels">
        <article className="panel breakdown-panel"><div className="panel-header"><div><h2>Expense breakdown</h2><p>Where your household money goes</p></div><span className="panel-period">{formatMonth(CURRENT_MONTH)}</span></div>
          <div className="breakdown-content"><div className="donut-wrap"><div className="donut-chart" style={{ background: categoryGradient(monthExpenses, total, currentHouse?.rent || 0) }} /><div className="donut-label"><small>Total expenses</small><strong>{formatCurrency(total)}</strong></div></div>
            <div className="category-legend">{breakdownCategories.map((category) => <div key={category}><i style={{ background: colors[category] }} /><span>{category}<strong>{formatCurrency(category === "Rent" ? currentHouse?.rent || 0 : monthExpenses.filter((expense) => expense.category === category).reduce((sum, expense) => sum + expense.amount, 0))}</strong></span></div>)}</div></div>
        </article>
        <article className="panel"><div className="panel-header"><div><h2>Recent activity</h2><p>Latest household updates</p></div></div>
          <div className="activity-list">{houseActivity.slice(0, 4).map((activity) => <div className="activity-row" key={activity.id}><span className="activity-check"><Icon name="check" size={13} /></span><span><strong>{activity.name}</strong> {activity.detail}<small>{activity.time}</small></span><b>{formatCurrency(activity.amount)}</b></div>)}</div>
        </article>
      </section>
      <section className="panel table-panel"><div className="panel-header"><div><h2>Monthly bills</h2><p>Bills for {formatMonth(CURRENT_MONTH)}</p></div><button className="link-button" onClick={() => setPage("bills")}>View all bills →</button></div><div className="table-scroll"><table><thead><tr><th>Expense</th><th>Category</th><th>Billing period</th><th>Split method</th><th>Amount</th><th>Status</th></tr></thead><tbody>{expenseTable(monthExpenses.slice(0, 5))}</tbody></table></div></section>
    </>;
    if (page === "bills") return <>
      <div className="page-heading"><div><h1>Monthly bills</h1><p>Enter a fresh amount for each bill every month.</p></div><button className="button primary-button" onClick={() => setShowExpense(true)}><Icon name="plus" size={15} />Add bill</button></div>
      <section className="metric-grid two-metrics"><Metric title="Bills this month" value={String(monthExpenses.length)} foot={formatMonth(CURRENT_MONTH)} icon="bills" /><Metric title="Total billed" value={formatCurrency(total)} foot={`For ${currentHouse?.name}`} icon="chart" /></section>
      <section className="panel table-panel"><div className="panel-header"><div><h2>All bills</h2><p>Each bill can use a different split rule.</p></div></div><div className="table-scroll"><table><thead><tr><th>Expense</th><th>Category</th><th>Billing period</th><th>Split method</th><th>Amount</th><th>Status</th></tr></thead><tbody>{expenseTable(monthExpenses)}</tbody></table></div></section>
    </>;
    if (page === "report") return <>
      <div className="page-heading"><div><h1>Report</h1><p>See each resident’s share of this month’s rent and bills.</p></div><button className="button" onClick={copyResidentReport}><Icon name="copy" size={15} />Copy report</button></div>
      {residentTotalsPanel()}
    </>;
    return <div className="settings-page">
      <div className="page-heading"><div><h1>Settings</h1><p>Preferences for your household workspace.</p></div></div>
      <section className="panel settings-panel"><div className="panel-header"><div><h2>Preferences</h2><p>Choose how your workspace behaves.</p></div></div>
        <div className="setting-row"><span><strong>Default currency</strong><small>Used for displaying expense amounts</small></span>
          <select aria-label="Default currency" value={currency} onChange={(event) => setCurrency(event.target.value as Currency)}><option value="USD">USD — US Dollar</option><option value="VND">VND — Vietnamese Dong</option></select>
        </div>
      </section>
      {currentHouse && <HouseConfiguration key={currentHouse.id} house={currentHouse} currency={currency} onSave={(rent, rentMethod, rentShares) => {
        setData((current) => ({ ...current, houses: current.houses.map((house) => house.id === currentHouse.id ? { ...house, rent, rentMethod, rentShares } : house) }));
        setNotice("House configuration saved.");
      }} onRequestAddResident={requestAddResident} onRemoveResident={(residentId) => {
        setData((current) => ({ ...current, houses: current.houses.map((house) => house.id === currentHouse.id ? { ...house, residents: house.residents.filter((resident) => resident.id !== residentId) } : house) }));
        setNotice("Resident removed.");
      }} />}
    </div>;
  }

  return (
    <div className={`manager-app ${theme}`}>
      <aside className="manager-sidebar">
        <button className="manager-brand" onClick={() => setEntered(false)} aria-label={`Back to ${currentHouse?.name || "home"} selection`}><span className="brand-icon"><Icon name="home" /></span><span className="manager-brand-name">{currentHouse?.name || "Household"}</span></button>
        <div className="side-label">WORKSPACE</div>
        <nav className="manager-nav" aria-label="Household navigation">{nav.map((item) => <button key={item.id} className={page === item.id ? "active" : ""} onClick={() => setPage(item.id)}><Icon name={item.icon} size={17} />{item.label}</button>)}</nav>
        <div className="sidebar-bottom"><div className="manager-profile"><CatNapIllustration /><img className="manager-profile-avatar" src={MANAGER_AVATAR} alt="Long Phan profile" /><span><strong>Long Phan</strong><small>Household manager</small></span></div></div>
      </aside>
      <main className="manager-main">
        <header className="manager-topbar"><div><button className="back-properties" onClick={() => setEntered(false)}>← All homes</button><span className="crumb-separator">/</span><span>{pageNames[page]}</span></div><div className="topbar-actions"><button className="theme-toggle" onClick={() => setTheme((current) => current === "dark" ? "light" : "dark")} aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}><Icon name={theme === "light" ? "moon" : "sun"} size={19} /></button></div></header>
        {apiStatus === "unavailable" && <div className="api-warning manager-api-warning" role="status">Java service unavailable. Changes are saved in this browser only.</div>}
        <div className="manager-content" key={page}>{pageContent()}</div>
      </main>
      {showExpense && currentHouse && <ExpenseDialog house={currentHouse} onClose={() => setShowExpense(false)} onSave={addExpense} />}
      {showHouse && <HouseDialog onClose={() => setShowHouse(false)} onSave={addHouse} />}
      {dialog && <ActionDialog {...dialog} onClose={() => setDialog(null)} />}
      {notice && <div className="toast" role="status">{notice}</div>}
    </div>
  );
}

function Metric({ title, value, foot, icon }: { title: string; value: string; foot: string; icon: string }) {
  return <article className="panel metric-card"><div className="metric-top"><span>{title}</span><i><Icon name={icon} size={15} /></i></div><strong className="metric-value">{value}</strong><small>{foot}</small></article>;
}

function categoryGradient(expenses: Expense[], total: number, rent: number) {
  if (!total) return "#ececf2";
  let position = 0;
  const stops = breakdownCategories.map((category) => {
    const amount = category === "Rent" ? rent : expenses.filter((expense) => expense.category === category).reduce((sum, expense) => sum + expense.amount, 0);
    const start = position;
    position += amount / total * 100;
    return `${colors[category]} ${start}% ${position}%`;
  });
  return `conic-gradient(${stops.join(",")})`;
}

export default App;
