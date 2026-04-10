document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEYS = {
    users: "users",
    currentUser: "currentUser",
    theme: "expenseTrackerTheme"
  };
  const THEMES = ["ocean", "forest", "sunset", "dark"];
  const THEME_LABELS = {
    ocean: "Ocean",
    forest: "Forest",
    sunset: "Sunset",
    dark: "Dark"
  };

  const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.users)) || {};
  const currentUser = localStorage.getItem(STORAGE_KEYS.currentUser);

  function saveUsers() {
    localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
  }

  function formatCurrency(value) {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 2
    }).format(Number(value) || 0);
  }

  function normalizeTheme(theme) {
    return THEMES.includes(theme) ? theme : "ocean";
  }

  function applyTheme(theme) {
    const selectedTheme = normalizeTheme(theme || localStorage.getItem(STORAGE_KEYS.theme));
    document.documentElement.setAttribute("data-theme", selectedTheme);
    localStorage.setItem(STORAGE_KEYS.theme, selectedTheme);
    document.querySelectorAll("#themeCycleBtn").forEach(button => {
      button.textContent = `Theme: ${THEME_LABELS[selectedTheme]}`;
      button.dataset.theme = selectedTheme;
    });
  }

  function initializeThemeControls() {
    applyTheme();
    document.querySelectorAll("#themeCycleBtn").forEach(button => {
      button.addEventListener("click", () => {
        const currentTheme = normalizeTheme(localStorage.getItem(STORAGE_KEYS.theme));
        const currentIndex = THEMES.indexOf(currentTheme);
        const nextTheme = THEMES[(currentIndex + 1) % THEMES.length];
        applyTheme(nextTheme);
        if (typeof updateThemeSensitiveUI === "function") {
          updateThemeSensitiveUI();
        }
      });
    });
  }

  function ensureUserShape(username) {
    if (!users[username]) return null;

    users[username].password ||= "";
    users[username].displayName ||= username;
    users[username].joinDate ||= new Date().toISOString().split("T")[0];
    users[username].expenses ||= [];
    users[username].income = Number(users[username].income) || 0;
    users[username].budget = Number(users[username].budget) || 0;
    users[username].profilePic ||= "";

    if (!Array.isArray(users[username].savings)) {
      const legacySavings = Number(users[username].savings) || 0;
      users[username].savings = legacySavings > 0
        ? [{ amount: legacySavings, date: new Date().toISOString().split("T")[0], type: "deposit" }]
        : [];
    }

    users[username].expenses = users[username].expenses.map(expense => ({
      title: expense.title || "Untitled",
      category: expense.category || "Other",
      amount: Number(expense.amount) || 0,
      date: expense.date || new Date().toISOString().split("T")[0]
    }));

    users[username].savings = users[username].savings
      .map(entry => ({
        amount: Number(entry.amount) || 0,
        date: entry.date || new Date().toISOString().split("T")[0],
        type: entry.type === "withdrawal" ? "withdrawal" : "deposit"
      }))
      .filter(entry => entry.amount > 0);

    return users[username];
  }

  function getSavingsTotal(user) {
    return user.savings.reduce((total, entry) => {
      return total + (entry.type === "withdrawal" ? -entry.amount : entry.amount);
    }, 0);
  }

  function buildMonthKey(dateString) {
    const date = new Date(dateString);
    const month = String(date.getMonth() + 1).padStart(2, "0");
    return `${date.getFullYear()}-${month}`;
  }

  function exportExpensesCSV(expenses) {
    let csv = "Title,Category,Amount,Date\n";
    expenses.forEach(expense => {
      csv += `"${expense.title.replace(/"/g, '""')}","${expense.category.replace(/"/g, '""')}",${expense.amount},${expense.date}\n`;
    });
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "expenses.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  initializeThemeControls();

  const registerForm = document.getElementById("registerForm");
  if (registerForm) {
    registerForm.addEventListener("submit", event => {
      event.preventDefault();
      const username = document.getElementById("registerUsername").value.trim();
      const password = document.getElementById("registerPassword").value.trim();

      if (!username || !password) {
        alert("Please fill in all fields.");
        return;
      }

      if (users[username]) {
        alert("Username already exists.");
        return;
      }

      users[username] = {
        password,
        displayName: username,
        joinDate: new Date().toISOString().split("T")[0],
        expenses: [],
        income: 0,
        budget: 0,
        savings: [],
        profilePic: ""
      };

      saveUsers();
      alert("Registration successful. Please log in.");
      window.location.href = "login.html";
    });
    return;
  }

  const loginForm = document.getElementById("loginForm");
  if (loginForm) {
    loginForm.addEventListener("submit", event => {
      event.preventDefault();
      const username = document.getElementById("loginUsername").value.trim();
      const password = document.getElementById("loginPassword").value.trim();

      if (!users[username] || users[username].password !== password) {
        alert("Invalid username or password.");
        return;
      }

      localStorage.setItem(STORAGE_KEYS.currentUser, username);
      window.location.href = "tracker.html";
    });
    return;
  }

  const expenseForm = document.getElementById("expenseForm");
  if (!expenseForm) {
    return;
  }

  if (!currentUser || !users[currentUser]) {
    window.location.href = "login.html";
    return;
  }

  const user = ensureUserShape(currentUser);
  saveUsers();

  const elements = {
    profileName: document.getElementById("profileName"),
    profileMeta: document.getElementById("profileMeta"),
    profileBadge: document.getElementById("profileBadge"),
    weeklyTotal: document.getElementById("weeklyTotal"),
    yearlyTotal: document.getElementById("yearlyTotal"),
    monthlyList: document.getElementById("monthlyList"),
    categoryList: document.getElementById("categoryList"),
    expenseHistory: document.getElementById("expenseHistory"),
    savingsTotal: document.getElementById("savingsTotal"),
    savingsProgress: document.getElementById("savingsProgress"),
    savingsHint: document.getElementById("savingsHint"),
    incomeInput: document.getElementById("incomeInput"),
    incomeDisplay: document.getElementById("incomeDisplay"),
    budgetInput: document.getElementById("budgetInput"),
    budgetDisplay: document.getElementById("budgetDisplay"),
    budgetAlert: document.getElementById("budgetAlert"),
    addSavingsInput: document.getElementById("addSavingsInput"),
    reduceSavingsInput: document.getElementById("reduceSavingsInput"),
    searchInput: document.getElementById("searchInput"),
    filterCategory: document.getElementById("filterCategory"),
    filterMonth: document.getElementById("filterMonth"),
    exportCSVBtn: document.getElementById("exportCSVBtn"),
    toggleExpensesBtn: document.getElementById("toggleExpensesBtn"),
    logoutBtn: document.getElementById("logoutBtn"),
    saveIncomeBtn: document.getElementById("saveIncomeBtn"),
    saveBudgetBtn: document.getElementById("saveBudgetBtn"),
    saveSavingsBtn: document.getElementById("saveSavingsBtn"),
    reduceSavingsBtn: document.getElementById("reduceSavingsBtn"),
    resetViewBtn: document.getElementById("resetViewBtn"),
    chartCanvas: document.getElementById("monthlyChart")
  };

  let chart;
  let showAllExpenses = false;

  function setDefaultExpenseDate() {
    const dateField = document.getElementById("date");
    if (dateField && !dateField.value) {
      dateField.value = new Date().toISOString().split("T")[0];
    }
  }

  function resetTrackerView() {
    elements.searchInput.value = "";
    elements.filterCategory.value = "";
    elements.filterMonth.value = "";
    elements.addSavingsInput.value = "";
    elements.reduceSavingsInput.value = "";
    elements.incomeInput.value = "";
    elements.budgetInput.value = "";
    expenseForm.reset();
    setDefaultExpenseDate();
    showAllExpenses = false;
    elements.toggleExpensesBtn.textContent = "Show All Expenses";
    window.scrollTo({ top: 0, behavior: "smooth" });
    updateTotals();
  }

  function logoutUser() {
    localStorage.removeItem(STORAGE_KEYS.currentUser);
    window.location.replace("login.html");
  }

  function renderProfile() {
    const initials = user.displayName
      .split(" ")
      .map(part => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    if (elements.profileName) {
      elements.profileName.textContent = user.displayName;
    }
    if (elements.profileMeta) {
      elements.profileMeta.textContent = `Joined ${user.joinDate}`;
    }
    if (elements.profileBadge) {
      elements.profileBadge.textContent = initials || "ET";
    }
  }

  function getFilteredExpenses() {
    let expenses = [...user.expenses].sort((a, b) => new Date(b.date) - new Date(a.date));

    const searchValue = elements.searchInput.value.trim().toLowerCase();
    const categoryValue = elements.filterCategory.value;
    const monthValue = elements.filterMonth.value;

    if (searchValue) {
      expenses = expenses.filter(expense => expense.title.toLowerCase().includes(searchValue));
    }

    if (categoryValue) {
      expenses = expenses.filter(expense => expense.category === categoryValue);
    }

    if (monthValue) {
      expenses = expenses.filter(expense => buildMonthKey(expense.date) === monthValue);
    }

    return expenses;
  }

  function renderChart(monthlyTotals) {
    if (chart) {
      chart.destroy();
    }

    const textColor = getComputedStyle(document.documentElement).getPropertyValue("--text").trim();
    const mutedColor = getComputedStyle(document.documentElement).getPropertyValue("--muted").trim();
    const primaryColor = getComputedStyle(document.documentElement).getPropertyValue("--primary").trim();

    chart = new Chart(elements.chartCanvas, {
      type: "line",
      data: {
        labels: Object.keys(monthlyTotals),
        datasets: [{
          label: "Monthly Spending",
          data: Object.values(monthlyTotals),
          borderColor: primaryColor,
          backgroundColor: "rgba(0, 0, 0, 0)",
          tension: 0.35,
          fill: false
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            labels: {
              color: textColor
            }
          }
        },
        scales: {
          x: {
            ticks: { color: mutedColor },
            grid: { color: "rgba(128, 128, 128, 0.12)" }
          },
          y: {
            ticks: {
              color: mutedColor,
              callback: value => formatCurrency(value)
            },
            grid: { color: "rgba(128, 128, 128, 0.12)" }
          }
        }
      }
    });
  }

  function updateTotals() {
    let weeklyTotal = 0;
    let yearlyTotal = 0;
    let totalSpent = 0;
    const monthlyTotals = {};
    const categoryTotals = {};
    const today = new Date();

    user.expenses.forEach(expense => {
      const expenseDate = new Date(expense.date);
      const amount = Number(expense.amount) || 0;
      yearlyTotal += amount;
      totalSpent += amount;

      const daysDiff = (today - expenseDate) / 86400000;
      if (daysDiff <= 7 && daysDiff >= 0) {
        weeklyTotal += amount;
      }

      const monthLabel = expenseDate.toLocaleString("en-NG", { month: "long", year: "numeric" });
      monthlyTotals[monthLabel] = (monthlyTotals[monthLabel] || 0) + amount;
      categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + amount;
    });

    const totalSavings = getSavingsTotal(user);
    const budget = Number(user.budget) || 0;
    const income = Number(user.income) || 0;
    const savingsPercent = income > 0 ? Math.min((totalSavings / income) * 100, 100) : 0;

    elements.weeklyTotal.textContent = formatCurrency(weeklyTotal);
    elements.yearlyTotal.textContent = formatCurrency(yearlyTotal);
    elements.savingsTotal.textContent = formatCurrency(totalSavings);
    elements.incomeDisplay.textContent = formatCurrency(income);
    elements.budgetDisplay.textContent = formatCurrency(budget);
    elements.savingsProgress.style.width = `${Math.max(savingsPercent, 0)}%`;
    elements.savingsHint.textContent = income > 0
      ? `Savings progress is ${savingsPercent.toFixed(1)}% of your monthly income.`
      : "Add your income to measure savings progress.";
    elements.budgetAlert.textContent = budget > 0 && totalSpent > budget
      ? `Budget exceeded by ${formatCurrency(totalSpent - budget)}.`
      : "";

    elements.monthlyList.innerHTML = "";
    const monthlyEntries = Object.entries(monthlyTotals);
    if (!monthlyEntries.length) {
      elements.monthlyList.innerHTML = '<li class="empty-state">No expenses recorded yet.</li>';
    } else {
      monthlyEntries.forEach(([month, amount]) => {
        const item = document.createElement("li");
        item.innerHTML = `<strong>${month}</strong><br><span class="expense-sub">${formatCurrency(amount)}</span>`;
        elements.monthlyList.appendChild(item);
      });
    }

    elements.categoryList.innerHTML = "";
    const categoryEntries = Object.entries(categoryTotals);
    if (!categoryEntries.length) {
      elements.categoryList.innerHTML = '<li class="empty-state">No category spending yet.</li>';
    } else {
      categoryEntries.forEach(([category, amount]) => {
        const item = document.createElement("li");
        item.innerHTML = `<strong>${category}</strong><br><span class="expense-sub">${formatCurrency(amount)}</span>`;
        elements.categoryList.appendChild(item);
      });
    }

    const filteredExpenses = getFilteredExpenses();
    const expensesToShow = showAllExpenses ? filteredExpenses : filteredExpenses.slice(0, 5);
    elements.expenseHistory.innerHTML = "";

    if (!expensesToShow.length) {
      elements.expenseHistory.innerHTML = '<li class="empty-state">No expenses match the current filters.</li>';
    } else {
      expensesToShow.forEach(expense => {
        const realIndex = user.expenses.indexOf(expense);
        const item = document.createElement("li");
        item.innerHTML = `
          <div class="expense-meta">
            <strong>${expense.title}</strong>
            <span class="expense-sub">${expense.category} | ${formatCurrency(expense.amount)} | ${expense.date}</span>
          </div>
          <div class="expense-actions">
            <button class="secondary-btn" type="button" onclick="editExpense(${realIndex})">Edit</button>
            <button class="danger-btn" type="button" onclick="deleteExpense(${realIndex})">Delete</button>
          </div>
        `;
        elements.expenseHistory.appendChild(item);
      });
    }

    renderChart(monthlyTotals);
  }

  function updateThemeSensitiveUI() {
    updateTotals();
  }

  window.editExpense = function(index) {
    const expense = user.expenses[index];
    if (!expense) return;

    const newTitle = prompt("Edit title", expense.title);
    if (newTitle === null) return;
    const newAmountValue = prompt("Edit amount", expense.amount);
    if (newAmountValue === null) return;
    const newAmount = Number(newAmountValue);

    if (!newTitle.trim() || newAmount <= 0) {
      alert("Please enter a valid title and amount.");
      return;
    }

    expense.title = newTitle.trim();
    expense.amount = newAmount;
    saveUsers();
    updateTotals();
  };

  window.deleteExpense = function(index) {
    if (index < 0 || index >= user.expenses.length) return;
    user.expenses.splice(index, 1);
    saveUsers();
    updateTotals();
  };

  elements.saveIncomeBtn.addEventListener("click", () => {
    const amount = Number(elements.incomeInput.value);
    if (amount < 0 || Number.isNaN(amount)) {
      alert("Enter a valid income amount.");
      return;
    }
    user.income = amount;
    saveUsers();
    elements.incomeInput.value = "";
    updateTotals();
  });

  elements.saveBudgetBtn.addEventListener("click", () => {
    const amount = Number(elements.budgetInput.value);
    if (amount < 0 || Number.isNaN(amount)) {
      alert("Enter a valid budget amount.");
      return;
    }
    user.budget = amount;
    saveUsers();
    elements.budgetInput.value = "";
    updateTotals();
  });

  elements.saveSavingsBtn.addEventListener("click", () => {
    const amount = Number(elements.addSavingsInput.value);
    if (amount <= 0 || Number.isNaN(amount)) {
      alert("Enter a valid savings amount.");
      return;
    }

    user.savings.push({
      amount,
      date: new Date().toISOString().split("T")[0],
      type: "deposit"
    });
    saveUsers();
    elements.addSavingsInput.value = "";
    updateTotals();
  });

  elements.reduceSavingsBtn.addEventListener("click", () => {
    const amount = Number(elements.reduceSavingsInput.value);
    const currentSavings = getSavingsTotal(user);

    if (amount <= 0 || Number.isNaN(amount)) {
      alert("Enter a valid amount to take out.");
      return;
    }

    if (amount > currentSavings) {
      alert("You cannot reduce more than your current savings balance.");
      return;
    }

    user.savings.push({
      amount,
      date: new Date().toISOString().split("T")[0],
      type: "withdrawal"
    });
    saveUsers();
    elements.reduceSavingsInput.value = "";
    updateTotals();
  });

  expenseForm.addEventListener("submit", event => {
    event.preventDefault();
    const title = document.getElementById("title").value.trim();
    const category = document.getElementById("category").value;
    const amount = Number(document.getElementById("amount").value);
    const date = document.getElementById("date").value;

    if (!title || !category || amount <= 0 || !date) {
      alert("Please fill in all expense fields with valid values.");
      return;
    }

    user.expenses.push({ title, category, amount, date });
    saveUsers();
    expenseForm.reset();
    updateTotals();
  });

  elements.exportCSVBtn.addEventListener("click", () => {
    exportExpensesCSV(getFilteredExpenses());
  });

  elements.toggleExpensesBtn.addEventListener("click", () => {
    showAllExpenses = !showAllExpenses;
    elements.toggleExpensesBtn.textContent = showAllExpenses ? "Show Last 5 Expenses" : "Show All Expenses";
    updateTotals();
  });

  elements.resetViewBtn.addEventListener("click", event => {
    event.preventDefault();
    resetTrackerView();
  });

  elements.searchInput.addEventListener("input", updateTotals);
  elements.filterCategory.addEventListener("change", updateTotals);
  elements.filterMonth.addEventListener("change", updateTotals);
  elements.logoutBtn.addEventListener("click", event => {
    event.preventDefault();
    logoutUser();
  });

  renderProfile();
  setDefaultExpenseDate();
  updateTotals();
});
