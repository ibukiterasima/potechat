import { storage } from "./storage.js";
export function isDarkMode() { return storage.get("dark", false); }
export function applyTheme(dark) { document.body.classList.toggle("dark", dark); storage.set("dark", dark); const button = document.querySelector("#theme-toggle"); if (button) { button.textContent = dark ? "☾" : "☼"; button.setAttribute("aria-label", dark ? "ライトモードに切り替え" : "ダークモードに切り替え"); } }
export function toggleTheme() { applyTheme(!document.body.classList.contains("dark")); }
export function initSettings() { applyTheme(isDarkMode()); document.querySelector("#theme-toggle").addEventListener("click", toggleTheme); }
