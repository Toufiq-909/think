# ChatGPT Auto Think Mode (Chrome Extension)

Automatically selects **Think** mode whenever you open [ChatGPT](https://chatgpt.com) or start a new chat.

## Installation (Load Unpacked)

1. Open Chrome and go to `chrome://extensions/`.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select this folder (`c:\Users\Toufiq\think`).
4. Open or refresh `https://chatgpt.com/`.

## Notes

- Click the extension icon to toggle auto-selection on/off or set a custom CSS selector if ChatGPT changes its button markup.
- If ChatGPT updates its UI and auto-detection misses the button, inspect the **Think** button in Chrome DevTools (`Right-click -> Inspect`), copy its `aria-label`, `data-testid`, or CSS selector, and paste it into the **Custom CSS selector** field in the popup.
