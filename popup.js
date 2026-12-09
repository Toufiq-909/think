const DEFAULT_SETTINGS = {
  enabled: true,
  customSelector: ""
};

const statePill = document.getElementById("statePill");
const toggleBtn = document.getElementById("toggleBtn");
const selectorEl = document.getElementById("customSelector");
const saveBtn = document.getElementById("saveBtn");
const statusEl = document.getElementById("status");

let currentEnabled = true;

function renderToggle(enabled) {
  currentEnabled = Boolean(enabled);
  statePill.textContent = currentEnabled ? "ON" : "OFF";
  statePill.className = `pill ${currentEnabled ? "on" : "off"}`;

  toggleBtn.textContent = currentEnabled ? "Turn OFF" : "Turn ON";
  toggleBtn.className = `toggle-btn ${currentEnabled ? "on" : "off"}`;
}

function showStatus(msg) {
  statusEl.textContent = msg;
  setTimeout(() => {
    if (statusEl.textContent === msg) {
      statusEl.textContent = "";
    }
  }, 1500);
}

chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
  renderToggle(stored.enabled);
  selectorEl.value = stored.customSelector || "";
});

toggleBtn.addEventListener("click", () => {
  const nextEnabled = !currentEnabled;
  chrome.storage.sync.set({ enabled: nextEnabled }, () => {
    renderToggle(nextEnabled);
    showStatus(nextEnabled ? "Auto-Think turned ON" : "Auto-Think turned OFF");
  });
});

saveBtn.addEventListener("click", () => {
  chrome.storage.sync.set(
    { customSelector: selectorEl.value.trim() },
    () => showStatus("Selector saved!")
  );
});
