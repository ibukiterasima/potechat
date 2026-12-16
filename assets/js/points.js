import { storage } from "./storage.js";
const START_POINTS = 0;
export function getPoints() { return storage.get("points", START_POINTS); }
export function addPoints(amount = 5) { const next = getPoints() + amount; storage.set("points", next); renderPoints(); return next; }
export function renderPoints() { const points = getPoints(); const level = Math.floor(points / 100) + 1; const progress = points % 100; const total = document.querySelector("#point-total"); const levelNumber = document.querySelector("#level-number"); const bar = document.querySelector("#level-progress"); const caption = document.querySelector("#level-caption"); if (total) total.textContent = points + " pt"; if (levelNumber) levelNumber.textContent = level; if (bar) bar.style.width = progress + "%"; if (caption) caption.textContent = "つぎのレベルまで " + (100 - progress) + "pt"; }
