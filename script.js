// ========== Theme Toggle ==========
const themeToggle = document.getElementById("toggle-theme");
const root = document.body;

themeToggle.addEventListener("change", () => {
  root.classList.toggle("dark", themeToggle.checked);
  localStorage.setItem("darkMode", themeToggle.checked);
});

window.addEventListener("DOMContentLoaded", () => {
  const savedTheme = localStorage.getItem("darkMode") === "true";
  themeToggle.checked = savedTheme;
  root.classList.toggle("dark", savedTheme);

  const activeTab = document.querySelector(".nav-links li.active")?.getAttribute("data-tab");
  document.querySelectorAll(".tab").forEach(tab => {
    tab.style.display = tab.id === activeTab ? "block" : "none";
  });

  updateUI();
});

// ========== Drawer Toggle ==========
document.getElementById("drawer-toggle").addEventListener("click", () => {
  document.querySelector(".sidebar.drawer").classList.toggle("open");
});

// ========== Tab Navigation ==========
document.querySelectorAll(".nav-links li").forEach(tab => {
  tab.addEventListener("click", () => {
    const tabId = tab.getAttribute("data-tab");

    // Show selected tab
    document.querySelectorAll(".tab").forEach(section => {
      section.style.display = "none";
    });
    document.getElementById(tabId).style.display = "block";

    // Highlight active tab
    document.querySelectorAll(".nav-links li").forEach(li => li.classList.remove("active"));
    tab.classList.add("active");

    // Auto-close drawer if in mobile/drawer mode
    const sidebar = document.querySelector(".sidebar.drawer");
    const isMobile = window.innerWidth < 768;
    if (sidebar.classList.contains("open") && isMobile) {
      sidebar.classList.remove("open");
    }

    updateUI();
  });
});


document.getElementById("go-summary").addEventListener("click", () => {
  document.querySelector("[data-tab='summary']").click();
});

// ========== Data ==========
let transactions = JSON.parse(localStorage.getItem("transactions")) || [];
let goalAmount = parseFloat(localStorage.getItem("goalAmount")) || 0;

// ========== DOM Elements ==========
const transactionForm = document.getElementById("transaction-form");
const transactionList = document.getElementById("transaction-list");
const filterSelect = document.getElementById("filter-category");

// ========== Add Transaction ==========
transactionForm.addEventListener("submit", e => {
  e.preventDefault();
  const amount = parseFloat(document.getElementById("amount").value);
  const type = document.getElementById("type").value;
  const category = document.getElementById("category").value;
  const date = document.getElementById("date").value;
  const note = document.getElementById("note").value;

  if (!amount || !type || !category || !date) return;

  const newTxn = { id: Date.now(), amount, type, category, date, note };
  transactions.push(newTxn);
  localStorage.setItem("transactions", JSON.stringify(transactions));
  transactionForm.reset();
  updateUI();
});

// ========== Delete ==========
function deleteTxn(id) {
  transactions = transactions.filter(t => t.id !== id);
  localStorage.setItem("transactions", JSON.stringify(transactions));
  updateUI();
}

// ========== Edit ==========
function editTxn(id) {
  const txn = transactions.find(t => t.id === id);
  if (!txn) return;

  document.getElementById("amount").value = txn.amount;
  document.getElementById("type").value = txn.type;
  document.getElementById("category").value = txn.category;
  document.getElementById("date").value = txn.date;
  document.getElementById("note").value = txn.note;

  deleteTxn(id); // remove old one — new form submit will replace it
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ========== Filter ==========
filterSelect.addEventListener("change", updateUI);

// ========== Render Transactions ==========
function renderTransactions() {
  const filter = filterSelect.value;
  transactionList.innerHTML = "";

  const filtered = transactions.filter(t => filter === "all" || t.category === filter);

  const incomes = filtered.filter(t => t.type === "income");
  const expenses = filtered.filter(t => t.type === "expense");

  if (incomes.length) {
    const incomeTitle = document.createElement("h3");
    incomeTitle.textContent = "Income";
    transactionList.appendChild(incomeTitle);
    incomes.forEach(addTxnCard);
  }

  if (expenses.length) {
    const expenseTitle = document.createElement("h3");
    expenseTitle.textContent = "Expense";
    transactionList.appendChild(expenseTitle);
    expenses.forEach(addTxnCard);
  }
}

function addTxnCard(txn) {
  const li = document.createElement("li");
  li.className = `transaction-card ${txn.type}`;
  li.innerHTML = `
    <span>${txn.category} - ₹${txn.amount}</span>
    <div>
      <small>${txn.date}</small>
      <button onclick="editTxn(${txn.id})">✏️</button>
      <button onclick="deleteTxn(${txn.id})">🗑</button>
    </div>
  `;
  transactionList.appendChild(li);
}

// ========== Populate Filter ==========
function populateFilter() {
  const cats = [...new Set(transactions.map(t => t.category))];
  filterSelect.innerHTML = `<option value="all">All</option>` +
    cats.map(c => `<option value="${c}">${c}</option>`).join("");
}

// ========== Summary ==========
function renderSummary() {
  const income = transactions.filter(t => t.type === "income").reduce((a, b) => a + b.amount, 0);
  const expense = transactions.filter(t => t.type === "expense").reduce((a, b) => a + b.amount, 0);
  const balance = income - expense;
  const now = new Date();
  const day = now.getDate();
  const totalDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();

  document.getElementById("total-income").textContent = income.toFixed(2);
  document.getElementById("total-expense").textContent = expense.toFixed(2);
  document.getElementById("balance").textContent = balance.toFixed(2);

  // Daily Averages
  document.getElementById("avg-income").textContent = (income / day).toFixed(2);
  document.getElementById("avg-expense").textContent = (expense / day).toFixed(2);

  // Top Category
  const counts = {};
  transactions.filter(t => t.type === "expense").forEach(t => {
    counts[t.category] = (counts[t.category] || 0) + t.amount;
  });
  let top = { category: "None", amount: 0 };
  for (let cat in counts) {
    if (counts[cat] > top.amount) {
      top = { category: cat, amount: counts[cat] };
    }
  }
  document.getElementById("top-category").textContent =
    top.amount ? `${top.category} – ₹${top.amount.toFixed(2)}` : "No expenses yet.";

  // Forecast
  const dailyAvg = expense / day;
  const projected = dailyAvg * totalDays;
  document.getElementById("forecast").textContent =
    `At this rate, you may spend ~₹${projected.toFixed(2)} this month.`;

  // Tip of the Day
  const tips = [
    "Track every rupee, even the small ones.",
    "Avoid impulse buys — wait 24 hours!",
    "Split needs vs wants before every purchase.",
    "Use categories to find overspending habits.",
    "Set small savings goals — they add up!",
    "Review subscriptions — are they all necessary?",
    "Log expenses daily to build discipline.",
  ];
  const tip = tips[Math.floor(Math.random() * tips.length)];
  document.getElementById("daily-tip").textContent = tip;
}

// ========== Category Chart ==========
function renderCategoryChart() {
  const ctx = document.getElementById("categoryChart").getContext("2d");
  const expenseData = transactions.filter(t => t.type === "expense");
  const grouped = {};

  expenseData.forEach(t => {
    grouped[t.category] = (grouped[t.category] || 0) + t.amount;
  });

  if (window.categoryChartInstance) {
    window.categoryChartInstance.destroy();
  }

  window.categoryChartInstance = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: Object.keys(grouped),
      datasets: [{
        data: Object.values(grouped),
        backgroundColor: ["#ef9a9a", "#ce93d8", "#80cbc4", "#b2dfdb", "#ffe082"]
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { position: "bottom" } }
    }
  });
}

// ========== Calendar ==========
function renderCalendar() {
  const calendar = document.getElementById("calendar-grid");
  if (!calendar) return;
  calendar.innerHTML = "";

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-indexed

  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const daysInMonth = lastDay.getDate();
  const startDay = firstDay.getDay(); // 0=Sunday

  // Group transactions by day
  const grouped = {};
  transactions.forEach(t => {
    const tDate = new Date(t.date);
    if (tDate.getMonth() === month && tDate.getFullYear() === year) {
      const day = tDate.getDate();
      if (!grouped[day]) grouped[day] = [];
      grouped[day].push(t);
    }
  });

  // Fill initial blanks (before 1st of month)
  for (let i = 0; i < startDay; i++) {
    const blank = document.createElement("div");
    blank.className = "calendar-day";
    calendar.appendChild(blank);
  }

  // Fill actual days
  for (let day = 1; day <= daysInMonth; day++) {
    const dayBox = document.createElement("div");
    dayBox.className = "calendar-day";
    const txns = grouped[day] || [];

    let content = `<strong>${day}</strong><ul>`;
    txns.forEach(t => {
      content += `<li>${t.category}: ₹${t.amount}</li>`;
    });
    content += `</ul>`;
    dayBox.innerHTML = content;
    calendar.appendChild(dayBox);
  }
}

// ========== Goal ==========
document.getElementById("goal-form").addEventListener("submit", e => {
  e.preventDefault();
  goalAmount = parseFloat(document.getElementById("monthly-goal").value);
  localStorage.setItem("goalAmount", goalAmount);
  renderGoal();
});

function renderGoal() {
  const saved = transactions.filter(t => t.type === "income")
    .reduce((a, t) => a + t.amount, 0) -
    transactions.filter(t => t.type === "expense")
    .reduce((a, t) => a + t.amount, 0);

  document.getElementById("goal-value").textContent = goalAmount.toFixed(2);
  document.getElementById("goal-progress").textContent = saved.toFixed(2);
  const pct = Math.min((saved / goalAmount) * 100, 100);
  document.getElementById("goal-bar").value = isNaN(pct) ? 0 : pct;
}

// ========== UI Update ==========
function updateUI() {
  renderTransactions();
  populateFilter();
  renderSummary();
  renderCategoryChart();
  renderCalendar();
  renderGoal();
}
