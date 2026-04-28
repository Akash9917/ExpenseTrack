const apiBase = "/api";

const els = {
  authScreen: document.getElementById("auth-screen"),
  appScreen: document.getElementById("app-screen"),
  authTabs: document.querySelectorAll(".auth-tab"),
  loginForm: document.getElementById("loginForm"),
  registerForm: document.getElementById("registerForm"),
  loginEmail: document.getElementById("loginEmail"),
  loginPassword: document.getElementById("loginPassword"),
  registerName: document.getElementById("registerName"),
  registerEmail: document.getElementById("registerEmail"),
  registerPassword: document.getElementById("registerPassword"),
  authMessage: document.getElementById("authMessage"),
  mainNav: document.getElementById("mainNav"),
  pages: document.querySelectorAll(".page"),
  logoutBtn: document.getElementById("logoutBtn"),
  dashGreeting: document.getElementById("dashGreeting"),
  sideAvatar: document.getElementById("sideAvatar"),
  sideUserName: document.getElementById("sideUserName"),
  recentList: document.getElementById("recentList"),
  monthlyBars: document.getElementById("monthlyBars"),
  expenseForm: document.getElementById("expenseForm"),
  expenseTypeBtns: document.querySelectorAll(".type-btn"),
  expenseAmount: document.getElementById("expenseAmount"),
  expenseDate: document.getElementById("expenseDate"),
  expenseDescription: document.getElementById("expenseDescription"),
  expenseCategory: document.getElementById("expenseCategory"),
  expenseNote: document.getElementById("expenseNote"),
  categoryForm: document.getElementById("categoryForm"),
  categoryName: document.getElementById("categoryName"),
  categoryType: document.getElementById("categoryType"),
  cardBalance: document.getElementById("cardBalance"),
  cardIncome: document.getElementById("cardIncome"),
  cardExpense: document.getElementById("cardExpense"),
  cardIncomeCount: document.getElementById("cardIncomeCount"),
  cardExpenseCount: document.getElementById("cardExpenseCount"),
  expenseTableBody: document.getElementById("expenseTableBody"),
  filterType: document.getElementById("filterType"),
  filterCategory: document.getElementById("filterCategory"),
  filterSort: document.getElementById("filterSort"),
  allTxnList: document.getElementById("allTxnList"),
  expenseCategoryReport: document.getElementById("expenseCategoryReport"),
  incomeCategoryReport: document.getElementById("incomeCategoryReport"),
  monthlySummary: document.getElementById("monthlySummary"),
  reportTrendChart: document.getElementById("reportTrendChart"),
  reportCategoryChart: document.getElementById("reportCategoryChart"),
  profileAvatar: document.getElementById("profileAvatar"),
  profileName: document.getElementById("profileName"),
  profileEmail: document.getElementById("profileEmail"),
  psTotal: document.getElementById("psTotal"),
  psDays: document.getElementById("psDays"),
  psCats: document.getElementById("psCats"),
  editName: document.getElementById("editName"),
  saveNameBtn: document.getElementById("saveNameBtn"),
  message: document.getElementById("message")
};

let currentUser = null;
let categories = [];
let expenses = [];
let addType = "INCOME";
let reportTrendChart = null;
let reportCategoryChart = null;

function showAuthMessage(text) { els.authMessage.textContent = text; }
function showMessage(text, isError = false) { els.message.textContent = text; els.message.style.color = isError ? "#ff5f8a" : "#ced2e8"; }
function safeSetHtml(el, html) { if (el) el.innerHTML = html; }

async function request(path, options = {}) {
  const response = await fetch(`${apiBase}${path}`, { headers: { "Content-Type": "application/json" }, ...options });
  const text = await response.text();
  if (!response.ok) throw new Error(text || `HTTP ${response.status}`);
  if (!text) return null;
  try { return JSON.parse(text); } catch { return text; }
}

function formatAmount(value) { return `Rs.${Number(value).toFixed(2)}`; }

function switchAuthTab(tab) {
  els.authTabs.forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  els.loginForm.classList.toggle("hidden", tab !== "login");
  els.registerForm.classList.toggle("hidden", tab !== "register");
  showAuthMessage("");
}

function showPage(page) {
  els.pages.forEach((p) => p.classList.toggle("active", p.id === `page-${page}`));
  els.mainNav.querySelectorAll(".nav-item").forEach((n) => n.classList.toggle("active", n.dataset.page === page));
  if (page === "transactions") renderAllTransactions();
  if (page === "reports") renderReports();
  if (page === "profile") renderProfile();
}

function enterApp(user) {
  currentUser = user;
  localStorage.setItem("et_current_user", String(user.id));
  els.authScreen.classList.add("hidden");
  els.appScreen.classList.remove("hidden");
  const name = user.name || "User";
  const init = name[0]?.toUpperCase() || "U";
  els.sideAvatar.textContent = init;
  els.sideUserName.textContent = name;
  els.profileAvatar.textContent = init;
  els.profileName.textContent = name;
  els.profileEmail.textContent = user.email;
  els.editName.value = name;
  const h = new Date().getHours();
  const greet = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  els.dashGreeting.textContent = `${greet}, ${name.toLowerCase()}!`;
  els.expenseDate.valueAsDate = new Date();
  showPage("dashboard");
}

function logout() {
  currentUser = null;
  localStorage.removeItem("et_current_user");
  els.appScreen.classList.add("hidden");
  els.authScreen.classList.remove("hidden");
}

function setType(type) {
  addType = type;
  els.expenseTypeBtns.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.type === type);
    btn.classList.toggle("income", btn.dataset.type === "INCOME");
    btn.classList.toggle("expense", btn.dataset.type === "EXPENSE");
  });
  renderCategoryOptions();
}

function renderCategoryOptions() {
  if (!els.expenseCategory) return;
  const list = categories.filter((c) => c.type === addType);
  els.expenseCategory.innerHTML = list.map((c) => `<option value="${c.id}">${c.name}</option>`).join("");
}

function getFilteredTransactions() {
  let list = [...expenses];
  if (els.filterType.value !== "ALL") list = list.filter((x) => x.type === els.filterType.value);
  if (els.filterCategory.value !== "ALL") list = list.filter((x) => String(x.category?.id) === els.filterCategory.value);

  switch (els.filterSort.value) {
    case "OLDEST": list.sort((a, b) => new Date(a.date) - new Date(b.date)); break;
    case "HIGHEST": list.sort((a, b) => Number(b.amount) - Number(a.amount)); break;
    case "LOWEST": list.sort((a, b) => Number(a.amount) - Number(b.amount)); break;
    default: list.sort((a, b) => new Date(b.date) - new Date(a.date));
  }
  return list;
}

function renderSummary() {
  const incomeList = expenses.filter((e) => e.type === "INCOME");
  const expenseList = expenses.filter((e) => e.type === "EXPENSE");
  const income = incomeList.reduce((s, e) => s + Number(e.amount), 0);
  const expense = expenseList.reduce((s, e) => s + Number(e.amount), 0);
  const balance = income - expense;
  els.cardIncome.textContent = formatAmount(income);
  els.cardExpense.textContent = formatAmount(expense);
  els.cardBalance.textContent = `${balance < 0 ? "-" : ""}${formatAmount(Math.abs(balance))}`;
  els.cardIncomeCount.textContent = `${incomeList.length} transactions`;
  els.cardExpenseCount.textContent = `${expenseList.length} transactions`;
}

function renderRecent() {
  const recent = [...expenses].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
  if (!recent.length) {
    safeSetHtml(els.recentList, "<div class='recent-item'><div><strong>No transactions yet.</strong><br><small>Add your first transaction</small></div></div>");
    return;
  }
  safeSetHtml(els.recentList, recent.map((t) => {
    const typeClass = t.type === "INCOME" ? "income" : "expense";
    return `<div class="recent-item">
      <div><div>${t.description || t.category?.name || "Transaction"}</div><small>${t.category?.name || "-"} | ${t.date}</small></div>
      <div class="recent-amount ${typeClass}">${t.type === "INCOME" ? "+" : "-"}${formatAmount(t.amount)}</div>
    </div>`;
  }).join(""));
}

function renderMonthlyOverview() {
  const months = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    months.push({ label: d.toLocaleString("en-US", { month: "short" }), month: d.getMonth(), year: d.getFullYear() });
  }

  const values = months.map((m) => {
    const inc = expenses.filter((e) => e.type === "INCOME").filter((e) => {
      const d = new Date(e.date); return d.getMonth() === m.month && d.getFullYear() === m.year;
    }).reduce((s, e) => s + Number(e.amount), 0);
    const exp = expenses.filter((e) => e.type === "EXPENSE").filter((e) => {
      const d = new Date(e.date); return d.getMonth() === m.month && d.getFullYear() === m.year;
    }).reduce((s, e) => s + Number(e.amount), 0);
    return { ...m, inc, exp };
  });

  const max = Math.max(1, ...values.map((v) => Math.max(v.inc, v.exp)));
  safeSetHtml(els.monthlyBars, values.map((v) => {
    const ih = Math.max(4, Math.round((v.inc / max) * 150));
    const eh = Math.max(4, Math.round((v.exp / max) * 150));
    return `<div class="bar-group"><div class="bars"><div class="bar income" style="height:${ih}px"></div><div class="bar expense" style="height:${eh}px"></div></div><div class="bar-label">${v.label}</div></div>`;
  }).join(""));
}

function renderTxnTable() {
  if (!els.expenseTableBody) return;
  const source = [...expenses].sort((a, b) => new Date(b.date) - new Date(a.date));
  if (!source.length) {
    els.expenseTableBody.innerHTML = "<tr><td colspan='6'>No transactions found.</td></tr>";
    return;
  }
  els.expenseTableBody.innerHTML = source.map((e) => {
    const cls = e.type === "INCOME" ? "income" : "expense";
    return `<tr>
      <td>${e.date}</td>
      <td><span class="badge ${cls}">${e.type}</span></td>
      <td>${e.category?.name || "-"}</td>
      <td>${e.description || "-"}</td>
      <td>${formatAmount(e.amount)}</td>
      <td><button class="delete-btn" data-id="${e.id}">Delete</button></td>
    </tr>`;
  }).join("");
}

function renderAllTransactions() {
  if (!els.allTxnList) return;
  const list = getFilteredTransactions();
  if (!list.length) {
    els.allTxnList.innerHTML = "<div class='recent-item'><div><strong>No transactions found</strong></div></div>";
    return;
  }
  els.allTxnList.innerHTML = list.map((t) => {
    const cls = t.type === "INCOME" ? "income" : "expense";
    return `<div class="recent-item">
      <div><div>${t.description || "Transaction"}</div><small>${t.category?.name || "-"} | ${t.date}</small></div>
      <div style="display:flex;align-items:center;gap:8px;">
        <div class="recent-amount ${cls}">${t.type === "INCOME" ? "+" : "-"}${formatAmount(t.amount)}</div>
        <button class="delete-btn" data-id="${t.id}">Delete</button>
      </div>
    </div>`;
  }).join("");
}

function renderCategoryFilter() {
  if (!els.filterCategory) return;
  const unique = [];
  const seen = new Set();
  expenses.forEach((t) => {
    if (t.category?.id && !seen.has(t.category.id)) {
      seen.add(t.category.id);
      unique.push(t.category);
    }
  });
  const current = els.filterCategory.value;
  els.filterCategory.innerHTML = `<option value="ALL">All Categories</option>${unique.map((c) => `<option value="${c.id}">${c.name}</option>`).join("")}`;
  if ([...els.filterCategory.options].some((o) => o.value === current)) els.filterCategory.value = current;
}

function renderReports() {
  if (!els.expenseCategoryReport || !els.incomeCategoryReport || !els.monthlySummary) return;
  const makeRows = (type) => {
    const map = new Map();
    expenses.filter((e) => e.type === type).forEach((e) => {
      const key = e.category?.name || "Other";
      map.set(key, (map.get(key) || 0) + Number(e.amount));
    });
    const arr = [...map.entries()].sort((a, b) => b[1] - a[1]);
    const max = arr[0]?.[1] || 1;
    return arr.length ? arr.map(([name, amount]) => `<div class="report-item"><span>${name}</span><div class="bar-wrap"><div class="bar-fill" style="width:${Math.round((amount / max) * 100)}%"></div></div><span>${formatAmount(amount)}</span></div>`).join("") : "No data yet";
  };

  els.expenseCategoryReport.innerHTML = makeRows("EXPENSE");
  els.incomeCategoryReport.innerHTML = makeRows("INCOME");

  const months = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(); d.setMonth(d.getMonth() - i);
    months.push({ label: d.toLocaleString("en-US", { month: "long", year: "numeric" }), month: d.getMonth(), year: d.getFullYear() });
  }

  const rows = months.map((m) => {
    const income = expenses.filter((e) => e.type === "INCOME").filter((e) => { const d = new Date(e.date); return d.getMonth() === m.month && d.getFullYear() === m.year; }).reduce((s, e) => s + Number(e.amount), 0);
    const expense = expenses.filter((e) => e.type === "EXPENSE").filter((e) => { const d = new Date(e.date); return d.getMonth() === m.month && d.getFullYear() === m.year; }).reduce((s, e) => s + Number(e.amount), 0);
    const bal = income - expense;
    return `<tr><td>${m.label}</td><td style="color:#2ed8a0">${formatAmount(income)}</td><td style="color:#ff5f8a">${formatAmount(expense)}</td><td style="color:${bal >= 0 ? "#2ed8a0" : "#ff5f8a"}">${formatAmount(Math.abs(bal))} ${bal >= 0 ? "▲" : "▼"}</td></tr>`;
  }).join("");

  els.monthlySummary.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Month</th><th>Income</th><th>Expense</th><th>Balance</th></tr></thead><tbody>${rows}</tbody></table></div>`;

  if (typeof Chart !== "undefined" && els.reportTrendChart && els.reportCategoryChart) {
    if (reportTrendChart) reportTrendChart.destroy();
    if (reportCategoryChart) reportCategoryChart.destroy();

    const trendLabels = months.map((m) => m.label);
    const trendIncome = months.map((m) => expenses
      .filter((e) => e.type === "INCOME")
      .filter((e) => { const d = new Date(e.date); return d.getMonth() === m.month && d.getFullYear() === m.year; })
      .reduce((s, e) => s + Number(e.amount), 0));
    const trendExpense = months.map((m) => expenses
      .filter((e) => e.type === "EXPENSE")
      .filter((e) => { const d = new Date(e.date); return d.getMonth() === m.month && d.getFullYear() === m.year; })
      .reduce((s, e) => s + Number(e.amount), 0));

    reportTrendChart = new Chart(els.reportTrendChart, {
      type: "line",
      data: {
        labels: trendLabels,
        datasets: [
          { label: "Income", data: trendIncome, borderColor: "#2ed8a0", backgroundColor: "rgba(46,216,160,0.12)", fill: true, tension: 0.3 },
          { label: "Expense", data: trendExpense, borderColor: "#ff5f8a", backgroundColor: "rgba(255,95,138,0.12)", fill: true, tension: 0.3 }
        ]
      },
      options: {
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: "#c9d2f0" } } },
        scales: { x: { ticks: { color: "#8f98b9" } }, y: { ticks: { color: "#8f98b9" } } }
      }
    });

    const catTotals = new Map();
    expenses.forEach((e) => {
      const key = e.category?.name || "Other";
      catTotals.set(key, (catTotals.get(key) || 0) + Number(e.amount));
    });

    const catLabels = [...catTotals.keys()];
    const catData = catLabels.map((k) => catTotals.get(k));
    const chartLabels = catLabels.length ? catLabels : ["No Data"];
    const chartValues = catData.length ? catData : [1];

    reportCategoryChart = new Chart(els.reportCategoryChart, {
      type: "doughnut",
      data: {
        labels: chartLabels,
        datasets: [{
          data: chartValues,
          backgroundColor: ["#6c8dff", "#2ed8a0", "#ff5f8a", "#f5a623", "#9b59b6", "#1abc9c"],
          hoverOffset: 8
        }]
      },
      options: { maintainAspectRatio: false, plugins: { legend: { labels: { color: "#c9d2f0" } } } }
    });
  }
}

function renderProfile() {
  if (!currentUser || !els.profileAvatar || !els.profileName || !els.profileEmail) return;
  els.profileAvatar.textContent = currentUser.name?.[0]?.toUpperCase() || "U";
  els.profileName.textContent = currentUser.name;
  els.profileEmail.textContent = currentUser.email;
  els.psTotal.textContent = expenses.length;
  const days = Math.max(1, Math.round((Date.now() - new Date(currentUser.createdAt || Date.now()).getTime()) / 86400000));
  els.psDays.textContent = days;
  els.psCats.textContent = new Set(expenses.map((e) => e.category?.id).filter(Boolean)).size;
}

async function refreshData() {
  if (!currentUser) return;
  expenses = await request(`/expenses/user/${currentUser.id}`) || [];
  categories = await request("/categories") || [];

  renderSummary();
  renderRecent();
  renderMonthlyOverview();
  renderTxnTable();
  renderCategoryOptions();
  renderCategoryFilter();
  renderAllTransactions();
  renderReports();
  renderProfile();
}

els.authTabs.forEach((b) => b.addEventListener("click", () => switchAuthTab(b.dataset.tab)));
els.mainNav.addEventListener("click", (e) => {
  const btn = e.target.closest(".nav-item");
  if (!btn) return;
  showPage(btn.dataset.page);
});
els.logoutBtn.addEventListener("click", logout);

els.loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    const users = await request("/users");
    const user = users.find((u) => u.email === els.loginEmail.value.trim() && u.password === els.loginPassword.value);
    if (!user) return showAuthMessage("Invalid email or password");
    enterApp(user);
    await refreshData();
  } catch (err) { showAuthMessage(`Login failed: ${err.message}`); }
});

els.registerForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    const user = await request("/users", { method: "POST", body: JSON.stringify({ name: els.registerName.value.trim(), email: els.registerEmail.value.trim(), password: els.registerPassword.value }) });
    enterApp(user);
    await refreshData();
  } catch (err) { showAuthMessage(`Register failed: ${err.message}`); }
});

els.expenseTypeBtns.forEach((btn) => btn.addEventListener("click", () => setType(btn.dataset.type)));

els.expenseForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser || !els.expenseCategory.value) return;
  const desc = els.expenseDescription.value.trim();
  const note = els.expenseNote.value.trim();
  const full = note ? `${desc} | ${note}` : desc;
  try {
    await request("/expenses", {
      method: "POST",
      body: JSON.stringify({
        user: { id: currentUser.id },
        category: { id: Number(els.expenseCategory.value) },
        amount: Number(els.expenseAmount.value),
        title: desc || "Transaction",
        description: full,
        date: els.expenseDate.value,
        type: addType
      })
    });
    els.expenseForm.reset();
    els.expenseDate.valueAsDate = new Date();
    await refreshData();
    showMessage("Transaction added successfully.");
  } catch (err) { showMessage(`Transaction save failed: ${err.message}`, true); }
});

els.categoryForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    await request("/categories", { method: "POST", body: JSON.stringify({ name: els.categoryName.value.trim(), type: els.categoryType.value }) });
    els.categoryForm.reset();
    await refreshData();
    showMessage("Category added.");
  } catch (err) { showMessage(`Category create failed: ${err.message}`, true); }
});

if (els.expenseTableBody) {
  els.expenseTableBody.addEventListener("click", async (e) => {
    const btn = e.target.closest(".delete-btn");
    if (!btn) return;
    try {
      await request(`/expenses/${btn.dataset.id}`, { method: "DELETE" });
      await refreshData();
      showMessage("Transaction deleted.");
    } catch (err) { showMessage(`Delete failed: ${err.message}`, true); }
  });
}

if (els.allTxnList) {
  els.allTxnList.addEventListener("click", async (e) => {
    const btn = e.target.closest(".delete-btn");
    if (!btn) return;
    try {
      await request(`/expenses/${btn.dataset.id}`, { method: "DELETE" });
      await refreshData();
      showMessage("Transaction deleted.");
    } catch (err) { showMessage(`Delete failed: ${err.message}`, true); }
  });
}

els.filterType.addEventListener("change", renderAllTransactions);
els.filterCategory.addEventListener("change", renderAllTransactions);
els.filterSort.addEventListener("change", renderAllTransactions);

els.saveNameBtn.addEventListener("click", async () => {
  if (!currentUser) return;
  const newName = els.editName.value.trim();
  if (!newName) return;
  try {
    await request("/users", { method: "POST", body: JSON.stringify({ ...currentUser, name: newName }) });
    currentUser.name = newName;
    enterApp(currentUser);
    await refreshData();
    showMessage("Name updated.");
  } catch {
    currentUser.name = newName;
    enterApp(currentUser);
    renderProfile();
    showMessage("Name updated locally.");
  }
});

async function init() {
  switchAuthTab("login");
  setType("INCOME");
  const savedId = localStorage.getItem("et_current_user");
  if (!savedId) return;
  try {
    const user = await request(`/users/${savedId}`);
    enterApp(user);
    await refreshData();
  } catch {
    localStorage.removeItem("et_current_user");
  }
}

init();
