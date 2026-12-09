(() => {
  const LOG_PREFIX = "[ChatGPT Auto-Think]";
  const DEFAULT_SETTINGS = {
    enabled: true,
    customSelector: ""
  };

  let settings = { ...DEFAULT_SETTINGS };
  let lastHandledUrl = "";
  let attemptTimer = null;
  let observer = null;
  let attemptsForCurrentRoute = 0;
  let isCheckingMenu = false;
  let lastUserInputTime = 0;
  const MAX_ATTEMPTS = 25;

  function log(...args) {
    console.log(LOG_PREFIX, ...args);
  }

  function getEditorElement() {
    const root = getComposerRoot() || document;
    return (
      root.querySelector('#prompt-textarea') ||
      root.querySelector('[contenteditable="true"]') ||
      root.querySelector("textarea")
    );
  }

  function getEditorText(editor) {
    if (!editor) return "";
    if (editor instanceof HTMLTextAreaElement || editor instanceof HTMLInputElement) {
      return editor.value.trim();
    }
    return (editor.textContent || "").trim();
  }

  function clearEditor(editor) {
    if (!editor) return;
    if (editor instanceof HTMLTextAreaElement || editor instanceof HTMLInputElement) {
      const setter = Object.getOwnPropertyDescriptor(
        Object.getPrototypeOf(editor),
        "value"
      )?.set;
      if (setter) {
        setter.call(editor, "");
      } else {
        editor.value = "";
      }
      editor.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }

    if (editor.isContentEditable) {
      editor.innerHTML = "<p><br></p>";
      editor.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "deleteContentBackward" }));
    }
  }

  function isVisible(el) {
    if (!el || !(el instanceof HTMLElement)) return false;
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function isButtonActive(el) {
    if (!el) return false;
    const ariaPressed = el.getAttribute("aria-pressed");
    const ariaChecked = el.getAttribute("aria-checked");
    const dataState = el.getAttribute("data-state");
    if (ariaPressed === "true" || ariaChecked === "true") return true;
    if (dataState === "on" || dataState === "checked" || dataState === "active") return true;
    if (el.hasAttribute("data-selected") && el.getAttribute("data-selected") !== "false") return true;
    return false;
  }

  function getComposerRoot() {
    return (
      document.querySelector("form") ||
      document.querySelector('[data-testid="composer"]') ||
      document.querySelector("main") ||
      document.body
    );
  }

  function matchesThinkLabel(text) {
    if (!text) return false;
    const normalized = text.trim().toLowerCase().replace(/\s+/g, " ");
    return (
      normalized === "think" ||
      normalized === "thinking" ||
      normalized === "extended thinking" ||
      normalized === "reason" ||
      /\bthink(ing)?\b/.test(normalized)
    );
  }

  function findDirectThinkButton() {
    if (settings.customSelector) {
      try {
        const custom = document.querySelector(settings.customSelector);
        if (custom && isVisible(custom)) return custom;
      } catch (err) {
        log("Invalid customSelector:", settings.customSelector, err);
      }
    }

    const root = getComposerRoot();
    if (!root) return null;

    // 1. Check explicit testids / aria-labels first
    const prioritySelectors = [
      'button[data-testid*="think" i]',
      'button[data-testid*="reason" i]',
      'button[aria-label*="think" i]',
      'button[aria-label*="reason" i]',
      '[role="button"][aria-label*="think" i]',
      '[role="switch"][aria-label*="think" i]'
    ];

    for (const sel of prioritySelectors) {
      const candidates = root.querySelectorAll(sel);
      for (const el of candidates) {
        if (isVisible(el)) return el;
      }
    }

    // 2. Check visible buttons inside the composer/form by text content
    const buttons = root.querySelectorAll('button, [role="button"], [role="switch"]');
    for (const el of buttons) {
      if (!isVisible(el)) continue;
      // Avoid sidebar / navigation buttons or editor elements
      if (
        el.closest("nav") ||
        el.closest("aside") ||
        el.closest('[contenteditable="true"]') ||
        el.closest("textarea") ||
        el.closest("input")
      ) {
        continue;
      }

      const label = [
        el.getAttribute("aria-label"),
        el.getAttribute("title"),
        el.textContent
      ]
        .filter(Boolean)
        .join(" ");

      if (matchesThinkLabel(label)) {
        return el;
      }
    }

    return null;
  }

  function findThinkMenuTrigger() {
    const root = getComposerRoot();
    if (!root) return null;

    // Look for composer "+" / tools / mode menu triggers
    const triggers = root.querySelectorAll(
      'button[aria-haspopup="menu"], button[command="toggle-popover"]'
    );
    for (const el of triggers) {
      if (!isVisible(el) || el.closest("nav") || el.closest("aside")) continue;
      const label = (el.getAttribute("aria-label") || el.textContent || "").toLowerCase();
      if (
        label.includes("add files") ||
        label.includes("tools") ||
        label.includes("more") ||
        label.includes("model") ||
        label.includes("mode") ||
        el.getAttribute("data-testid") === "composer-plus-btn"
      ) {
        return el;
      }
    }
    return null;
  }

  function findThinkMenuItem() {
    const items = document.querySelectorAll(
      '[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"], [popover] button'
    );
    for (const el of items) {
      if (!isVisible(el)) continue;
      const text = (el.getAttribute("aria-label") || el.textContent || "").trim();
      if (matchesThinkLabel(text)) {
        return el;
      }
    }
    return null;
  }

  function safeClick(el) {
    if (!el) return;
    const editor = getEditorElement();
    const textBefore = getEditorText(editor);
    const clickTime = Date.now();

    el.click();

    // If the editor was empty before our click and a stray character (e.g. "s")
    // gets inserted without any trusted user input, clean it up.
    if (textBefore === "") {
      for (const delay of [30, 120, 300]) {
        setTimeout(() => {
          if (lastUserInputTime >= clickTime) return;
          const currentEditor = getEditorElement();
          const textAfter = getEditorText(currentEditor);
          if (textAfter && textAfter.length <= 2) {
            log("Clearing stray input inserted during Think selection:", JSON.stringify(textAfter));
            clearEditor(currentEditor);
          }
        }, delay);
      }
    }
  }

  function tryActivateThink() {
    if (!settings.enabled || isCheckingMenu) return;

    const currentUrl = window.location.pathname + window.location.search;
    if (lastHandledUrl === currentUrl) return;

    attemptsForCurrentRoute += 1;

    // First, check if a direct Think button/pill is present
    const directBtn = findDirectThinkButton();
    if (directBtn) {
      if (isButtonActive(directBtn)) {
        log("Think mode is already active.");
        lastHandledUrl = currentUrl;
        return;
      }
      log("Clicking direct Think button:", directBtn);
      safeClick(directBtn);
      lastHandledUrl = currentUrl;
      return;
    }

    // Second, check if Think is inside an already-open popover/menu
    const openMenuItem = findThinkMenuItem();
    if (openMenuItem) {
      if (!isButtonActive(openMenuItem)) {
        log("Clicking Think menu item:", openMenuItem);
        safeClick(openMenuItem);
      }
      lastHandledUrl = currentUrl;
      return;
    }

    // Third, if we have waited a few cycles and still no direct button, try opening the composer tools/mode menu once
    if (attemptsForCurrentRoute === 6) {
      const trigger = findThinkMenuTrigger();
      if (trigger) {
        log("Opening composer menu to look for Think mode:", trigger);
        isCheckingMenu = true;
        safeClick(trigger);
        setTimeout(() => {
          try {
            const item = findThinkMenuItem();
            if (item) {
              if (!isButtonActive(item)) {
                log("Selecting Think from menu:", item);
                safeClick(item);
              }
              lastHandledUrl = currentUrl;
            } else {
              // Close menu by toggling the trigger again instead of dispatching key events
              safeClick(trigger);
            }
          } finally {
            isCheckingMenu = false;
          }
        }, 200);
        return;
      }
    }

    if (attemptsForCurrentRoute < MAX_ATTEMPTS) {
      scheduleAttempt(400);
    } else {
      log("Could not find Think mode button on this page.");
      lastHandledUrl = currentUrl;
    }
  }

  function scheduleAttempt(delay = 250) {
    if (attemptTimer) clearTimeout(attemptTimer);
    attemptTimer = setTimeout(tryActivateThink, delay);
  }

  function onRouteChange() {
    const currentUrl = window.location.pathname + window.location.search;
    if (currentUrl !== lastHandledUrl) {
      attemptsForCurrentRoute = 0;
      scheduleAttempt(300);
    }
  }

  function hookHistoryNavigation() {
    const origPushState = history.pushState;
    const origReplaceState = history.replaceState;

    history.pushState = function (...args) {
      const result = origPushState.apply(this, args);
      onRouteChange();
      return result;
    };

    history.replaceState = function (...args) {
      const result = origReplaceState.apply(this, args);
      onRouteChange();
      return result;
    };

    window.addEventListener("popstate", onRouteChange);
  }

  function startObserver() {
    if (observer) observer.disconnect();
    observer = new MutationObserver(() => {
      const currentUrl = window.location.pathname + window.location.search;
      if (settings.enabled && lastHandledUrl !== currentUrl) {
        scheduleAttempt(250);
      }
    });
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true
    });
  }

  function init() {
    window.addEventListener(
      "keydown",
      (e) => {
        if (e.isTrusted) lastUserInputTime = Date.now();
      },
      true
    );
    window.addEventListener(
      "paste",
      (e) => {
        if (e.isTrusted) lastUserInputTime = Date.now();
      },
      true
    );

    chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
      settings = { ...DEFAULT_SETTINGS, ...stored };
      hookHistoryNavigation();
      startObserver();
      scheduleAttempt(400);
    });

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "sync") return;
      if (changes.enabled) {
        settings.enabled = changes.enabled.newValue;
        if (settings.enabled) {
          lastHandledUrl = "";
          attemptsForCurrentRoute = 0;
          scheduleAttempt(200);
        }
      }
      if (changes.customSelector) {
        settings.customSelector = changes.customSelector.newValue || "";
      }
    });
  }

  init();
})();
