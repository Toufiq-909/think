const DEFAULT_SETTINGS = {
  enabled: true
};

function updateBadge(enabled) {
  chrome.action.setBadgeText({ text: enabled ? "ON" : "OFF" });
  chrome.action.setBadgeBackgroundColor({
    color: enabled ? "#2ea043" : "#6e7681"
  });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
    updateBadge(Boolean(stored.enabled));
  });
});

chrome.runtime.onStartup.addListener(() => {
  chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
    updateBadge(Boolean(stored.enabled));
  });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && changes.enabled) {
    updateBadge(Boolean(changes.enabled.newValue));
  }
});
