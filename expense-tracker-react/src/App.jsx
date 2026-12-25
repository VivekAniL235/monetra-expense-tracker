
import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  ArrowLeftRight,
  ChartNoAxesCombined,
  Download,
  Sun,
  Moon,
  Plus,
  Search,
  Pencil,
  Trash2,
  Wallet,
  TrendingUp,
  CalendarDays,
  Utensils,
  Car,
  ShoppingBag,
  GraduationCap,
  CircleEllipsis,
  X,
  Sparkles,
  ArrowUpRight,
  IndianRupee,
  UserRound,
  ShieldCheck,
  LogOut,
  CheckCircle2,
} from "lucide-react";

import "./App.css";
import Analytics from "./components/Analytics";

const API_URL = "http://127.0.0.1:8000";

function getTodayDate() {
  const today = new Date();
  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");
}

const categoryIcons = {
  Food: Utensils,
  Travel: Car,
  Shopping: ShoppingBag,
  Education: GraduationCap,
  Other: CircleEllipsis,
};

const categoryColors = {
  Food: "#f59e0b",
  Travel: "#38bdf8",
  Shopping: "#c084fc",
  Education: "#34d399",
  Other: "#fb7185",
};

function App() {
  const [token, setToken] = useState(() => localStorage.getItem("monetra_token") || "");
  const [currentUser, setCurrentUser] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authReady, setAuthReady] = useState(false);

  const [expenses, setExpenses] = useState([]);
  const [loadingExpenses, setLoadingExpenses] = useState(true);
 const [apiError, setApiError] = useState("");

  const authHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  });

  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");
  const [date, setDate] = useState(getTodayDate());
  const [fieldErrors, setFieldErrors] = useState({});

  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("All");
  const [selectedMonth, setSelectedMonth] = useState("All");

  const [activePage, setActivePage] = useState("Dashboard");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const [theme, setTheme] = useState(
    () => localStorage.getItem("theme") || "dark"
  );

  // Validate the saved login token and load only this user's expenses.
  useEffect(() => {
    let cancelled = false;

    async function loadAccount() {
      if (!token) {
        setCurrentUser(null);
        setExpenses([]);
        setAuthReady(true);
        setLoadingExpenses(false);
        return;
      }

      setLoadingExpenses(true);
      try {
        const meResponse = await fetch(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!meResponse.ok) throw new Error("Your session has expired. Please log in again.");
        const meData = await meResponse.json();

        const expensesResponse = await fetch(`${API_URL}/expenses`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!expensesResponse.ok) throw new Error("Could not load your expenses.");
        const expensesData = await expensesResponse.json();

        if (!cancelled) {
          setCurrentUser(meData.user);
          setExpenses(expensesData.expenses || []);
          setApiError("");
        }
      } catch (error) {
        if (!cancelled) {
          localStorage.removeItem("monetra_token");
          setToken("");
          setCurrentUser(null);
          setExpenses([]);
          setAuthError(error.message);
        }
      } finally {
        if (!cancelled) {
          setAuthReady(true);
          setLoadingExpenses(false);
        }
      }
    }

    loadAccount();
    return () => { cancelled = true; };
  }, [token]);

  async function handleAuth(event) {
    event.preventDefault();
    setAuthError("");

    if (!authEmail.trim() || !authPassword) {
      setAuthError("Enter your email and password.");
      return;
    }
    if (authMode === "register" && authPassword.length < 8) {
      setAuthError("Password must contain at least 8 characters.");
      return;
    }

    setAuthBusy(true);
    try {
      const response = await fetch(
        `${API_URL}/auth/${authMode === "register" ? "register" : "login"}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: authEmail.trim().toLowerCase(),
            password: authPassword,
          }),
        }
      );
      const data = await response.json();
      if (!response.ok) {
        const detail = data.detail;
        throw new Error(
          typeof detail === "string"
            ? detail
            : Array.isArray(detail)
              ? detail.map((item) => item.msg).join(", ")
              : "Authentication failed."
        );
      }

      localStorage.setItem("monetra_token", data.access_token);
      setAuthPassword("");
      setToken(data.access_token);
    } catch (error) {
      setAuthError(error.message || "Could not connect to the backend.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function changePassword(event) {
    event.preventDefault();
    setPasswordMessage("");
    setPasswordError("");

    if (newPassword.length < 8) {
      setPasswordError("Your new password must contain at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("The new passwords do not match.");
      return;
    }
    if (currentPassword === newPassword) {
      setPasswordError("Choose a password different from your current password.");
      return;
    }

    setPasswordBusy(true);
    try {
      const response = await fetch(`${API_URL}/auth/change-password`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        const detail = data.detail;
        throw new Error(
          typeof detail === "string"
            ? detail
            : Array.isArray(detail)
              ? detail.map((item) => item.msg).join(", ")
              : "Could not change your password."
        );
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMessage(data.message || "Password changed successfully. Please log in again.");
      // The backend does not revoke existing JWTs, so clear this session on the client.
      window.setTimeout(() => logout(), 900);
    } catch (error) {
      setPasswordError(error.message || "Could not change your password.");
    } finally {
      setPasswordBusy(false);
    }
  }

  function logout() {
    localStorage.removeItem("monetra_token");
    setToken("");
    setCurrentUser(null);
    setExpenses([]);
    setAuthEmail("");
    setAuthPassword("");
    setAuthError("");
    resetForm();
  }

  useEffect(() => {
    localStorage.setItem("theme", theme);
  }, [theme]);

  function getExpenseDate(expense) {
    return expense.date ||
      new Date(expense.id).toISOString().slice(0, 10);
  }

  function resetForm() {
    setName("");
    setAmount("");
    setCategory("Food");
    setDate(getTodayDate());
    setEditingId(null);
    setFieldErrors({});
  }

  async function addExpense() {
    const errors = {};
    const numericAmount = Number(amount);

    if (!name.trim()) {
      errors.name = "Please enter an expense name.";
    } else if (name.trim().length > 255) {
      errors.name = "Name must be 255 characters or fewer.";
    }

    if (amount.trim() === "" || !Number.isFinite(numericAmount)) {
      errors.amount = "Please enter an amount.";
    } else if (numericAmount <= 0) {
      errors.amount = "Amount must be greater than ₹0.";
    } else if (numericAmount > 9999999999.99) {
      errors.amount = "Amount is too large.";
    } else if (!/^\d+(\.\d{1,2})?$/.test(amount.trim())) {
      errors.amount = "Use up to 2 decimal places.";
    }

    if (!date) {
      errors.date = "Please choose a date.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    const expenseData = { name: name.trim(), amount: Number(amount), category, date };

    try {
      setApiError("");
      const isEditing = editingId !== null;
      const response = await fetch(
        isEditing ? `${API_URL}/expenses/${editingId}` : `${API_URL}/expenses`,
        {
          method: isEditing ? "PUT" : "POST",
          headers: authHeaders(),
          body: JSON.stringify(expenseData),
        }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Could not save the expense.");

      if (isEditing) {
        setExpenses((current) => current.map((expense) =>
          expense.id === editingId ? data.expense : expense
        ));
      } else {
        setExpenses((current) => [...current, data.expense]);
      }
      resetForm();
    } catch (error) {
      console.error("Could not save expense:", error);
      setApiError(error.message || "Could not save the expense.");
      alert(error.message || "Could not save the expense.");
    }
  }

  function editExpense(expense) {
    setFieldErrors({});
    setName(expense.name);
    setAmount(String(expense.amount));
    setCategory(expense.category);
    setDate(getExpenseDate(expense));
    setEditingId(expense.id);
    setActivePage("Transactions");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteExpense(id) {
    if (!window.confirm("Delete this expense?")) return;

    try {
      setApiError("");
      const response = await fetch(`${API_URL}/expenses/${id}`, { method: "DELETE", headers: authHeaders() });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Could not delete the expense.");
      setExpenses((current) => current.filter((expense) => expense.id !== id));
      if (editingId === id) resetForm();
    } catch (error) {
      console.error("Could not delete expense:", error);
      setApiError(error.message || "Could not delete the expense.");
      alert(error.message || "Could not delete the expense.");
    }
  }

  const filteredExpenses = expenses.filter((expense) => {
    const matchesSearch = expense.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesCategory =
      filterCategory === "All" ||
      expense.category === filterCategory;

    const matchesMonth =
      selectedMonth === "All" ||
      getExpenseDate(expense).startsWith(selectedMonth);

    return matchesSearch && matchesCategory && matchesMonth;
  });

  const total = expenses.reduce(
    (sum, expense) => sum + expense.amount,
    0
  );

  const currentMonth = getTodayDate().slice(0, 7);

  const monthlyExpenses = expenses.filter((expense) =>
    getExpenseDate(expense).startsWith(currentMonth)
  );

  const monthlyTotal = monthlyExpenses.reduce(
    (sum, expense) => sum + expense.amount,
    0
  );

  const averageExpense = expenses.length
    ? total / expenses.length
    : 0;

  const availableMonths = [
    ...new Set(
      expenses.map((expense) => getExpenseDate(expense).slice(0, 7))
    ),
  ].sort().reverse();

  const categoryTotals = ["Food", "Travel", "Shopping", "Education", "Other"]
    .map((item) => ({
      name: item,
      total: expenses
        .filter((expense) => expense.category === item)
        .reduce((sum, expense) => sum + expense.amount, 0),
    }))
    .sort((a, b) => b.total - a.total);

  function exportCSV() {
    if (!expenses.length) {
      alert("No expenses to export.");
      return;
    }

    const headers = ["Name", "Amount", "Category", "Date"];

    const rows = expenses.map((expense) => [
      expense.name,
      expense.amount,
      expense.category,
      getExpenseDate(expense),
    ]);

    const csvContent = [headers, ...rows]
      .map((row) =>
        row.map((value) =>
          `"${String(value).replace(/"/g, '""')}"`
        ).join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "expenses.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  const money = (value) =>
    `₹${Number(value).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    })}`;

  const navigation = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Transactions", icon: ArrowLeftRight },
    { name: "Analytics", icon: ChartNoAxesCombined },
    { name: "Account", icon: UserRound },
  ];

  if (!authReady) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#0b1020", color: "#fff", fontFamily: "inherit" }}>
        <p>Loading Monetra...</p>
      </div>
    );
  }

  if (!token || !currentUser) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "radial-gradient(circle at top left, #25305a, #0b1020 55%)", color: "#f8fafc", fontFamily: "inherit" }}>
        <div style={{ width: "100%", maxWidth: 430, padding: 32, borderRadius: 22, background: "rgba(20, 27, 48, .96)", border: "1px solid rgba(148,163,184,.2)", boxShadow: "0 24px 80px rgba(0,0,0,.35)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 28 }}>
            <div style={{ width: 46, height: 46, display: "grid", placeItems: "center", borderRadius: 14, background: "linear-gradient(135deg,#8b5cf6,#4f46e5)" }}>
              <Wallet size={24} color="white" />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 25 }}>Monetra</h1>
              <span style={{ color: "#94a3b8", fontSize: 11, letterSpacing: 1.5 }}>PERSONAL FINANCE</span>
            </div>
          </div>

          <h2 style={{ margin: "0 0 8px", fontSize: 24 }}>
            {authMode === "login" ? "Welcome back" : "Create your account"}
          </h2>
          <p style={{ color: "#aab5ca", margin: "0 0 24px", lineHeight: 1.5 }}>
            {authMode === "login" ? "Log in to manage your expenses." : "Register to start tracking your spending securely."}
          </p>

          <form onSubmit={handleAuth} style={{ display: "grid", gap: 15 }}>
            <label style={{ display: "grid", gap: 7, color: "#cbd5e1", fontSize: 14 }}>
              Email
              <input
                type="email"
                autoComplete="email"
                required
                value={authEmail}
                onChange={(event) => setAuthEmail(event.target.value)}
                placeholder="you@example.com"
                style={{ boxSizing: "border-box", width: "100%", padding: "13px 14px", borderRadius: 10, border: "1px solid #39445f", background: "#111a2e", color: "#fff", outlineColor: "#8b5cf6" }}
              />
            </label>
            <label style={{ display: "grid", gap: 7, color: "#cbd5e1", fontSize: 14 }}>
              Password
              <input
                type="password"
                autoComplete={authMode === "login" ? "current-password" : "new-password"}
                required
                minLength={authMode === "register" ? 8 : 1}
                value={authPassword}
                onChange={(event) => setAuthPassword(event.target.value)}
                placeholder={authMode === "register" ? "At least 8 characters" : "Your password"}
                style={{ boxSizing: "border-box", width: "100%", padding: "13px 14px", borderRadius: 10, border: "1px solid #39445f", background: "#111a2e", color: "#fff", outlineColor: "#8b5cf6" }}
              />
            </label>

            {authError && (
              <div role="alert" style={{ padding: "11px 13px", borderRadius: 9, background: "rgba(239,68,68,.12)", color: "#fca5a5", fontSize: 13 }}>
                {authError}
              </div>
            )}

            <button type="submit" disabled={authBusy} style={{ border: 0, borderRadius: 10, padding: 14, marginTop: 4, background: "linear-gradient(135deg,#8b5cf6,#4f46e5)", color: "white", fontWeight: 700, cursor: authBusy ? "wait" : "pointer", opacity: authBusy ? .7 : 1 }}>
              {authBusy ? "Please wait..." : authMode === "login" ? "Log in" : "Create account"}
            </button>
          </form>

          <p style={{ textAlign: "center", color: "#aab5ca", fontSize: 14, margin: "22px 0 0" }}>
            {authMode === "login" ? "New to Monetra?" : "Already have an account?"}{" "}
            <button type="button" onClick={() => { setAuthMode(authMode === "login" ? "register" : "login"); setAuthError(""); }} style={{ border: 0, background: "none", color: "#c4b5fd", fontWeight: 700, cursor: "pointer" }}>
              {authMode === "login" ? "Create an account" : "Log in"}
            </button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`app-shell ${theme}`}>

      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Wallet size={23} />
          </div>
          <div>
            <h2>Monetra</h2>
            <span>PERSONAL FINANCE</span>
          </div>
        </div>

        <div className="sidebar-section">
          <p className="sidebar-heading">WORKSPACE</p>

          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`nav-item ${
                  activePage === item.name ? "active" : ""
                }`}
                onClick={() => setActivePage(item.name)}
              >
                <Icon size={19} />
                <span>{item.name}</span>

                {activePage === item.name && (
                  <span className="active-indicator" />
                )}
              </button>
            );
          })}
        </div>

        <div className="sidebar-section tools-section">
          <p className="sidebar-heading">TOOLS</p>

          <button className="nav-item" onClick={exportCSV}>
            <Download size={19} />
            <span>Export data</span>
          </button>
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <Sparkles size={19} />
            <strong>Stay on track</strong>
            <p>Small steps today create better financial habits.</p>
          </div>

          <div style={{ padding: "10px 12px", marginBottom: 10, borderRadius: 10, background: "rgba(148,163,184,.10)", overflowWrap: "anywhere" }}>
            <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 4 }}>SIGNED IN AS</div>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{currentUser?.email}</div>
            <button type="button" onClick={() => setActivePage("Account")} style={{ marginTop: 8, padding: 0, border: 0, background: "none", color: "var(--muted)", cursor: "pointer", fontSize: 12 }}>Account settings</button>
            <button type="button" onClick={logout} style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8, padding: 0, border: 0, background: "none", color: "#f87171", cursor: "pointer", fontSize: 12 }}><LogOut size={13} /> Log out</button>
          </div>

          <button
            className="theme-toggle"
            onClick={() =>
              setTheme(theme === "dark" ? "light" : "dark")
            }
          >
            {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
            <span>
              {theme === "dark" ? "Light appearance" : "Dark appearance"}
            </span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">

        {apiError && (
          <div role="alert" style={{ padding: "12px 16px", marginBottom: 16, borderRadius: 10, background: "rgba(239,68,68,.12)", color: "#ef4444" }}>
            {apiError}
          </div>
        )}
        {loadingExpenses && (
          <div style={{ padding: "12px 0", color: "var(--muted)" }}>Loading expenses from your database...</div>
        )}

        <header className="topbar">
          <div>
            <p className="breadcrumb">WORKSPACE / {activePage.toUpperCase()}</p>
            <h1>{activePage}</h1>
          </div>

          <div className="topbar-right">
            <div className="today-label">
              <CalendarDays size={17} />
              {new Date().toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </div>

            <button
              className="top-theme-button"
              onClick={() =>
                setTheme(theme === "dark" ? "light" : "dark")
              }
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
            </button>
          </div>
        </header>

        {/* DASHBOARD */}
        {activePage === "Dashboard" && (
          <>
            <section className="welcome-banner">
              <div className="welcome-content">
                <span className="eyebrow">
                  <Sparkles size={14} /> YOUR FINANCIAL OVERVIEW
                </span>

                <h2>Take control of your money.</h2>

                <p>
                  Understand your spending, track your habits
                  and make every rupee count.
                </p>

                <button
                  className="primary-button"
                  onClick={() => setActivePage("Transactions")}
                >
                  <Plus size={18} />
                  Add a transaction
                </button>
              </div>

              <div className="welcome-art">
                <div className="art-orbit orbit-one" />
                <div className="art-orbit orbit-two" />
                <div className="art-wallet">
                  <Wallet size={65} strokeWidth={1.2} />
                  <span>₹</span>
                </div>
                <div className="floating-symbol symbol-one">+</div>
                <div className="floating-symbol symbol-two">₹</div>
                <div className="floating-symbol symbol-three">✦</div>
              </div>
            </section>

            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-top">
                  <span>Total spending</span>
                  <div className="stat-icon violet">
                    <Wallet size={20} />
                  </div>
                </div>
                <h3>{money(total)}</h3>
                <p>Across all transactions</p>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>This month</span>
                  <div className="stat-icon blue">
                    <CalendarDays size={20} />
                  </div>
                </div>
                <h3>{money(monthlyTotal)}</h3>
                <p>Spending this month</p>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Transactions</span>
                  <div className="stat-icon green">
                    <ArrowLeftRight size={20} />
                  </div>
                </div>
                <h3>{expenses.length}</h3>
                <p>Total recorded entries</p>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Average expense</span>
                  <div className="stat-icon orange">
                    <TrendingUp size={20} />
                  </div>
                </div>
                <h3>{money(averageExpense)}</h3>
                <p>Per transaction</p>
              </div>
            </section>

            <section className="dashboard-grid">
              <div className="panel spending-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">YOUR MONEY</span>
                    <h3>Spending analytics</h3>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => setActivePage("Analytics")}
                  >
                    View details <ArrowUpRight size={16} />
                  </button>
                </div>

                <Analytics expenses={expenses} />
              </div>

              <div className="panel category-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">BREAKDOWN</span>
                    <h3>Where it goes</h3>
                  </div>
                </div>

                {expenses.length === 0 ? (
                  <p className="empty-state">
                    Add expenses to see your spending breakdown.
                  </p>
                ) : (
                  <div className="category-list">
                    {categoryTotals.map((item) => {
                      const Icon = categoryIcons[item.name];
                      const percentage = total
                        ? (item.total / total) * 100
                        : 0;

                      return (
                        <div className="category-item" key={item.name}>
                          <div className="category-info">
                            <div
                              className="category-icon"
                              style={{
                                color: categoryColors[item.name],
                                background: `${categoryColors[item.name]}18`,
                              }}
                            >
                              <Icon size={17} />
                            </div>

                            <span>{item.name}</span>
                            <strong>{money(item.total)}</strong>
                          </div>

                          <div className="progress-track">
                            <div
                              className="progress-fill"
                              style={{
                                width: `${percentage}%`,
                                background: categoryColors[item.name],
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>

            <section className="panel recent-panel">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">ACTIVITY</span>
                  <h3>Recent transactions</h3>
                </div>

                <button
                  className="text-button"
                  onClick={() => setActivePage("Transactions")}
                >
                  See all <ArrowUpRight size={16} />
                </button>
              </div>

              {expenses.length === 0 ? (
                <p className="empty-state">Your transactions will appear here.</p>
              ) : (
                <div className="transaction-list">
                  {[...expenses]
                    .sort((a, b) => getExpenseDate(b).localeCompare(getExpenseDate(a)))
                    .slice(0, 5)
                    .map((expense) => {
                      const Icon = categoryIcons[expense.category] || CircleEllipsis;

                      return (
                        <div className="transaction-row" key={expense.id}>
                          <div className="transaction-main">
                            <div
                              className="transaction-icon"
                              style={{
                                color: categoryColors[expense.category],
                                background: `${categoryColors[expense.category]}18`,
                              }}
                            >
                              <Icon size={19} />
                            </div>

                            <div>
                              <strong>{expense.name}</strong>
                              <span>
                                {expense.category} · {getExpenseDate(expense)}
                              </span>
                            </div>
                          </div>

                          <strong className="transaction-amount">
                            − {money(expense.amount)}
                          </strong>
                        </div>
                      );
                    })}
                </div>
              )}
            </section>
          </>
        )}

        {/* TRANSACTIONS */}
        {activePage === "Transactions" && (
          <>
            <section className="page-intro">
              <div>
                <span className="eyebrow">MANAGE YOUR MONEY</span>
                <h2>Your transactions</h2>
                <p>Track, edit and organise all your expenses.</p>
              </div>
              <div className="transaction-count">
                {expenses.length} records
              </div>
            </section>

            <section className="panel form-panel">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">NEW ENTRY</span>
                  <h3>
                    {editingId !== null ? "Edit expense" : "Add an expense"}
                  </h3>
                </div>
                {editingId !== null && (
                  <button className="icon-button" onClick={resetForm}>
                    <X size={18} />
                  </button>
                )}
              </div>

              <div className="expense-form">
                <label>
                  Expense name
                  <input
                    placeholder="e.g. Lunch, groceries..."
                    value={name}
                    maxLength={255}
                    aria-invalid={Boolean(fieldErrors.name)}
                    onChange={(e) => {
                      setName(e.target.value);
                      setFieldErrors((current) => ({ ...current, name: "" }));
                    }}
                  />
                  {fieldErrors.name && (
                    <small role="alert" style={{ color: "#ef4444", marginTop: 5 }}>
                      {fieldErrors.name}
                    </small>
                  )}
                </label>

                <label>
                  Amount (₹)
                  <input
                    type="number"
                    min="0.01"
                    max="9999999999.99"
                    step="0.01"
                    placeholder="0.00"
                    value={amount}
                    aria-invalid={Boolean(fieldErrors.amount)}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      setFieldErrors((current) => ({ ...current, amount: "" }));
                    }}
                  />
                  {fieldErrors.amount && (
                    <small role="alert" style={{ color: "#ef4444", marginTop: 5 }}>
                      {fieldErrors.amount}
                    </small>
                  )}
                </label>

                <label>
                  Category
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    <option>Food</option>
                    <option>Travel</option>
                    <option>Shopping</option>
                    <option>Education</option>
                    <option>Other</option>
                  </select>
                </label>

                <label>
                  Date
                  <input
                    type="date"
                    value={date}
                    aria-invalid={Boolean(fieldErrors.date)}
                    onChange={(e) => {
                      setDate(e.target.value);
                      setFieldErrors((current) => ({ ...current, date: "" }));
                    }}
                  />
                  {fieldErrors.date && (
                    <small role="alert" style={{ color: "#ef4444", marginTop: 5 }}>
                      {fieldErrors.date}
                    </small>
                  )}
                </label>

                <div className="form-actions">
                  <button className="primary-button" onClick={addExpense}>
                    <Plus size={17} />
                    {editingId !== null ? "Save changes" : "Add expense"}
                  </button>

                  {editingId !== null && (
                    <button className="secondary-button" onClick={resetForm}>
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </section>

            <section className="panel transactions-panel">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">HISTORY</span>
                  <h3>All transactions</h3>
                </div>
                <button className="secondary-button" onClick={exportCSV}>
                  <Download size={16} /> Export CSV
                </button>
              </div>

              <div className="filter-bar">
                <div className="search-box">
                  <Search size={18} />
                  <input
                    placeholder="Search transactions..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>

                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                >
                  <option value="All">All categories</option>
                  <option>Food</option>
                  <option>Travel</option>
                  <option>Shopping</option>
                  <option>Education</option>
                  <option>Other</option>
                </select>

                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                >
                  <option value="All">All months</option>
                  {availableMonths.map((month) => (
                    <option key={month} value={month}>{month}</option>
                  ))}
                </select>
              </div>

              {filteredExpenses.length === 0 ? (
                <p className="empty-state">No matching transactions found.</p>
              ) : (
                <div className="transaction-list">
                  {filteredExpenses.map((expense) => {
                    const Icon = categoryIcons[expense.category] || CircleEllipsis;

                    return (
                      <div className="transaction-row" key={expense.id}>
                        <div className="transaction-main">
                          <div
                            className="transaction-icon"
                            style={{
                              color: categoryColors[expense.category],
                              background: `${categoryColors[expense.category]}18`,
                            }}
                          >
                            <Icon size={19} />
                          </div>

                          <div>
                            <strong>{expense.name}</strong>
                            <span>
                              {expense.category} · {getExpenseDate(expense)}
                            </span>
                          </div>
                        </div>

                        <strong className="transaction-amount">
                          − {money(expense.amount)}
                        </strong>

                        <div className="row-actions">
                          <button
                            className="icon-button"
                            title="Edit"
                            onClick={() => editExpense(expense)}
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            className="icon-button delete-button"
                            title="Delete"
                            onClick={() => deleteExpense(expense.id)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {/* ANALYTICS */}
        {activePage === "Analytics" && (
          <>
            <section className="page-intro">
              <div>
                <span className="eyebrow">INSIGHTS & REPORTS</span>
                <h2>Understand your spending</h2>
                <p>Explore your spending patterns and category breakdown.</p>
              </div>
            </section>

            <section className="panel analytics-full-panel">
              <Analytics expenses={expenses} />
            </section>
          </>
        )}

        {/* ACCOUNT */}
        {activePage === "Account" && (
          <>
            <section className="page-intro">
              <div>
                <span className="eyebrow">YOUR ACCOUNT</span>
                <h2>Profile & security</h2>
                <p>Manage your Monetra account and keep your sign-in secure.</p>
              </div>
            </section>

            <section className="panel" style={{ padding: 24, marginBottom: 20 }}>
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">PROFILE</span>
                  <h3>Account information</h3>
                </div>
                <div style={{ width: 44, height: 44, borderRadius: 14, display: "grid", placeItems: "center", background: "rgba(139,92,246,.15)", color: "#a78bfa" }}>
                  <UserRound size={22} />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
                <div style={{ padding: 16, borderRadius: 12, background: "rgba(148,163,184,.08)" }}>
                  <div style={{ color: "var(--muted)", fontSize: 12, marginBottom: 7 }}>EMAIL ADDRESS</div>
                  <strong style={{ overflowWrap: "anywhere" }}>{currentUser?.email || "—"}</strong>
                </div>
                <div style={{ padding: 16, borderRadius: 12, background: "rgba(148,163,184,.08)" }}>
                  <div style={{ color: "var(--muted)", fontSize: 12, marginBottom: 7 }}>ACCOUNT ID</div>
                  <strong>#{currentUser?.id ?? "—"}</strong>
                </div>
                <div style={{ padding: 16, borderRadius: 12, background: "rgba(148,163,184,.08)" }}>
                  <div style={{ color: "var(--muted)", fontSize: 12, marginBottom: 7 }}>MEMBER SINCE</div>
                  <strong>{currentUser?.created_at ? new Date(currentUser.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "—"}</strong>
                </div>
              </div>
            </section>

            <section className="panel" style={{ padding: 24, marginBottom: 20 }}>
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">SECURITY</span>
                  <h3>Change password</h3>
                </div>
                <div style={{ width: 44, height: 44, borderRadius: 14, display: "grid", placeItems: "center", background: "rgba(52,211,153,.13)", color: "#34d399" }}>
                  <ShieldCheck size={22} />
                </div>
              </div>
              <p style={{ color: "var(--muted)", marginTop: -5, marginBottom: 20, lineHeight: 1.6 }}>
                Use a unique password with at least 8 characters. You will be signed out after changing it.
              </p>

              <form onSubmit={changePassword} style={{ display: "grid", gap: 15, maxWidth: 520 }}>
                <label style={{ display: "grid", gap: 7 }}>
                  Current password
                  <input type="password" autoComplete="current-password" required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} placeholder="Enter current password" />
                </label>
                <label style={{ display: "grid", gap: 7 }}>
                  New password
                  <input type="password" autoComplete="new-password" required minLength={8} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="At least 8 characters" />
                </label>
                <label style={{ display: "grid", gap: 7 }}>
                  Confirm new password
                  <input type="password" autoComplete="new-password" required minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Re-enter new password" />
                </label>

                {passwordError && <div role="alert" style={{ padding: "11px 13px", borderRadius: 9, background: "rgba(239,68,68,.12)", color: "#ef4444", fontSize: 13 }}>{passwordError}</div>}
                {passwordMessage && <div role="status" style={{ display: "flex", alignItems: "center", gap: 8, padding: "11px 13px", borderRadius: 9, background: "rgba(16,185,129,.12)", color: "#34d399", fontSize: 13 }}><CheckCircle2 size={17} />{passwordMessage}</div>}

                <div className="form-actions">
                  <button className="primary-button" type="submit" disabled={passwordBusy}>
                    <ShieldCheck size={17} />
                    {passwordBusy ? "Updating..." : "Update password"}
                  </button>
                  <button className="secondary-button" type="button" onClick={() => { setCurrentPassword(""); setNewPassword(""); setConfirmPassword(""); setPasswordError(""); setPasswordMessage(""); }}>
                    Clear
                  </button>
                </div>
              </form>
            </section>

            <section className="panel" style={{ padding: 24 }}>
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">PREFERENCES</span>
                  <h3>Appearance</h3>
                </div>
              </div>
              <p style={{ color: "var(--muted)", marginTop: -5, lineHeight: 1.6 }}>
                Your selected appearance is saved on this device.
              </p>
              <button className="secondary-button" type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
                {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
                Switch to {theme === "dark" ? "light" : "dark"} appearance
              </button>
            </section>

            <section className="panel" style={{ padding: 24, marginTop: 20, border: "1px solid rgba(248,113,113,.25)" }}>
              <div className="panel-heading">
                <div>
                  <span className="eyebrow" style={{ color: "#f87171" }}>SESSION</span>
                  <h3>Sign out of Monetra</h3>
                </div>
              </div>
              <p style={{ color: "var(--muted)", marginTop: -5, lineHeight: 1.6 }}>
                This removes the saved login session from this browser. Your expenses remain stored in your account.
              </p>
              <button type="button" onClick={logout} className="secondary-button" style={{ color: "#f87171" }}>
                <LogOut size={17} /> Log out
              </button>
            </section>
          </>
        )}

        <footer className="app-footer">
          <span>MONETRA · PERSONAL FINANCE TRACKER</span>
          <span>Make every rupee count.</span>
        </footer>
      </main>
    </div>
  );
}

export default App;
 