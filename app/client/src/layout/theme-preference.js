const STORAGE_KEY = "wattwise-theme";

/** Electric Midnight is the default; explicit light preference is persistent. */
export function readTheme() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", theme === "light" ? "#F3F5F7" : "#111827");
}

export function saveTheme(theme) {
  applyTheme(theme);
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Theme remains available for this session even if storage is blocked.
  }
}
