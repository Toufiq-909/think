const DEFAULT_SETTINGS = {
  enabled: true,
  customSelector: ""
};

const enabledEl = document.getElementById("enabled");
const selectorEl = document.getElementById("customSelector");
const saveBtn = document.getElementById("save");
const statusEl = document.getElementById("status");

chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
  enabledEl.checked = Boolean(stored.enabled);
  selectorEl.value = stored.customSelector || "";
});

saveBtn.addEventListener("click", () => {
  chrome.storage.sync.set(
    {
      enabled: enabledEl.checked,
      customSelector: selectorEl.value.trim()
    },
    () => {
      statusEl.textContent = "Saved!";
      setTimeout(() => {
        statusEl.textContent = "";
      }, 1500);
    }
  );
});
