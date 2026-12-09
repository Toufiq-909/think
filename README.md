# ChatGPT Auto Think Mode (Chrome Extension)

Automatically selects **Think** mode whenever you open [ChatGPT](https://chatgpt.com) or start a new chat.

## Installation

### 1. Download the extension
Clone the repository:
```bash
git clone https://github.com/Toufiq-909/think.git
```
Or click **Code -> Download ZIP** on GitHub and extract the folder.

### 2. Load into Chrome (or Edge / Brave)
1. Open Chrome and go to `chrome://extensions/` (or `edge://extensions/` / `brave://extensions/`).
2. Enable **Developer mode** using the toggle in the top-right corner.
3. Click **Load unpacked**.
4. Select the extracted/cloned `think` folder (the folder containing `manifest.json`).
5. Open or refresh `https://chatgpt.com/`.

## Usage

- **ON / OFF Toggle:** Click the extension icon in the Chrome toolbar and click **Turn ON** / **Turn OFF**. The toolbar icon badge shows **ON** (green) or **OFF** (gray).
- **Custom CSS Selector (Optional):** If ChatGPT updates its UI and auto-detection misses the **Think** button, right-click the **Think** button -> **Inspect**, copy its CSS selector (e.g., `button[aria-label="Think"]`), paste it into **Custom CSS selector**, and click **Save Selector**.

## Updating

If you cloned with Git, pull the latest changes and click the **Reload** icon on the extension card in `chrome://extensions/`:
```bash
git pull
```
