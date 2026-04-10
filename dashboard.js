document.addEventListener("DOMContentLoaded", () => {

  console.log("Dashboard loaded...");

  let users = JSON.parse(localStorage.getItem("users")) || {};
  let currentUser = localStorage.getItem("currentUser");

  console.log("Current User:", currentUser);
  console.log("Users Store:", users);

  // Redirect if not logged in
  if (!currentUser || !users[currentUser]) {
    alert("Session expired. Login again.");
    window.location.href = "login.html";
    return;
  }

  const user = users[currentUser];

  // ================= FIX USER STRUCTURE =================
  user.expenses ||= [];
  user.savings ||= [];
  user.income ||= 0;
  user.budget ||= 0;
  user.displayName ||= currentUser;
  user.joinDate ||= new Date().toISOString().split("T")[0];
  user.profilePic ||= "default-profile.png";

  // Fix broken expense data
  user.expenses = user.expenses.map(exp => ({
    title: exp.title || "Unknown",
    category: exp.category || "Other",
    amount: Number(exp.amount) || 0,
    date: exp.date || new Date().toISOString().split("T")[0]
  }));

  function saveUsers() {
    users[currentUser] = user; // sync user object
    localStorage.setItem("users", JSON.stringify(users));
  }

  saveUsers();

  // ================= PROFILE =================
  const profileName = document.getElementById("profileName");
  const profileMeta = document.getElementById("profileMeta");
  const profilePic = document.getElementById("profilePic");

  function loadProfile() {
    if (profileName) profileName.textContent = `👤 ${user.displayName}`;
    if (profileMeta) profileMeta.textContent = `Joined: ${user.joinDate}`;
    if (profilePic) profilePic.src = user.profilePic || "default-profile.png";

    // preload settings inputs
    const displayInput = document.getElementById("displayNameInput");
    if (displayInput) displayInput.value = user.displayName;
  }

  loadProfile();

  // ================= SETTINGS MODAL =================
  const settingsBtn = document.getElementById("settingsBtn");
  const settingsModal = document.getElementById("settingsModal");
  const closeBtn = document.querySelector(".closeBtn");

  if (settingsBtn && settingsModal) {
    settingsBtn.addEventListener("click", () => {
      settingsModal.style.display = "flex";
    });
  }

  if (closeBtn && settingsModal) {
    closeBtn.addEventListener("click", () => {
      settingsModal.style.display = "none";
    });
  }

  window.addEventListener("click", (e) => {
    if (e.target === settingsModal) {
      settingsModal.style.display = "none";
    }
  });

  // ================= CHANGE DISPLAY NAME =================
  document.getElementById("saveDisplayNameBtn")?.addEventListener("click", () => {
    const input = document.getElementById("displayNameInput");
    const newName = input.value.trim();

    if (!newName) return alert("Enter a valid name");

    user.displayName = newName;
    saveUsers();
    loadProfile();
    alert("Display name updated!");
  });

  // ================= CHANGE PROFILE PICTURE =================
  document.getElementById("saveProfilePicBtn")?.addEventListener("click", () => {
    const fileInput = document.getElementById("profilePicInput");
    const file = fileInput.files[0];

    if (!file) return alert("Choose an image");

    const reader = new FileReader();
    reader.onload = () => {
      user.profilePic = reader.result;
      saveUsers();
      loadProfile();
      alert("Profile picture updated!");
    };
    reader.readAsDataURL(file);
  });

  // ================= CHANGE PASSWORD =================
  document.getElementById("savePasswordBtn")?.addEventListener("click", () => {
    const passInput = document.getElementById("passwordInput");
    const newPass = passInput.value.trim();

    if (!newPass) return alert("Enter a password");

    user.password = newPass;
    saveUsers();
    passInput.value = "";
    alert("Password updated!");
  });

  // ================= DASHBOARD TOTALS =================
  const weeklyTotalEl = document.getElementById("weeklyTotal");
  const yearlyTotalEl = document.getElementById("yearlyTotal");
  const savingsTotalEl = document.getElementById("savingsTotal");
  const savingsProgress = document.getElementById("savingsProgress");
  const budgetDisplay = document.getElementById("budgetDisplay");
  const budgetAlert = document.getElementById("budgetAlert");

  function updateDashboard() {
    let weekly = 0;
    let yearly = 0;
    let spent = 0;
    let savings = 0;

    const today = new Date();

    user.expenses.forEach(exp => {
      const amount = Number(exp.amount) || 0;
      const date = new Date(exp.date);

      yearly += amount;
      spent += amount;

      const days = (today - date) / (1000 * 60 * 60 * 24);
      if (days <= 7 && days >= 0) weekly += amount;
    });

    user.savings.forEach(s => savings += Number(s.amount) || 0);

    if (weeklyTotalEl) weeklyTotalEl.textContent = `₦${weekly}`;
    if (yearlyTotalEl) yearlyTotalEl.textContent = `₦${yearly}`;
    if (savingsTotalEl) savingsTotalEl.textContent = `₦${savings}`;
    if (budgetDisplay) budgetDisplay.textContent = `₦${user.budget}`;

    if (budgetAlert) {
      budgetAlert.textContent =
        user.budget > 0 && spent > user.budget
          ? "⚠ Budget exceeded!"
          : "";
    }

    if (savingsProgress) {
      let percent = user.income > 0 ? (savings / user.income) * 100 : 0;
      savingsProgress.style.width = `${Math.min(percent, 100)}%`;
    }
  }

  updateDashboard();

  // ================= LOGOUT =================
  document.getElementById("logoutBtn")?.addEventListener("click", () => {
    localStorage.removeItem("currentUser");
    window.location.href = "login.html";
  });
  document.getElementById("openTrackerBtn")?.addEventListener("click", () => {
  window.location.href = "tracker.html";
});


});
