import { storage, createId, formatTime } from "./storage.js";
import { createMascotAvatar } from "./mascot.js";
import { addPoints } from "./points.js";
import { generateLocalReply, inspectDevice, getRuntimeInfo } from "../../ai/engine/model-loader.js";
import { saveMemory, memoryContext, detectMemoryCandidate } from "../../ai/memory/database.js";

let messages = storage.get("messages", []);
let isFirstRun = storage.get("messages", null) === null;
let favorites = storage.get("favorites", []);
const list = document.querySelector("#message-list");
const input = document.querySelector("#message-input");
const form = document.querySelector("#chat-form");
let busy = false;

function save() { storage.set("messages", messages); }
function addMessage(role, text) {
  const item = { id: createId(), role, text, time: formatTime() };
  messages.push(item); save(); renderMessages(); return item;
}
function makeMessage(item) {
  const article = document.createElement("article");
  article.className = "message " + (item.role === "user" ? "user" : "bot");
  if (item.role !== "user") article.append(createMascotAvatar());
  const body = document.createElement("div"); body.className = "message-body";
  const author = document.createElement("div"); author.className = "message-author";
  author.textContent = item.role === "user" ? "あなた" : "ポテちゃんAI";
  const bubble = document.createElement("div"); bubble.className = "message-bubble"; bubble.textContent = item.text;
  const time = document.createElement("div"); time.className = "message-time"; time.textContent = item.time;
  body.append(author, bubble, time);
  if (item.role === "assistant") {
    const tools = document.createElement("div"); tools.className = "message-tools";
    const fav = document.createElement("button"); fav.type = "button";
    fav.textContent = favorites.some(x => x.id === item.id) ? "★ 保存済み" : "☆ お気に入り";
    fav.addEventListener("click", () => {
      if (!favorites.some(x => x.id === item.id)) {
        favorites.push(item); storage.set("favorites", favorites);
        fav.textContent = "★ 保存済み"; window.showToast("お気に入りに保存したよ！");
      }
    });
    tools.append(fav); body.append(tools);
  }
  article.append(body); return article;
}
export function renderMessages() {
  list.replaceChildren();
  if (!messages.length && isFirstRun) {
    isFirstRun = false;
    messages = [{ id: createId(), role: "assistant",
      text: "やっほー！ポテちゃんだよ〜！\\n最初にAIモデルを準備したら、この端末の中でおしゃべりできるよ！",
      time: formatTime() }];
    save();
  }
  messages.forEach(item => list.append(makeMessage(item)));
  list.scrollTop = list.scrollHeight;
}
function setStatus(text, progress = null) {
  let el = document.querySelector("#ai-status");
  if (!el) { el = document.createElement("div"); el.id = "ai-status"; el.className = "ai-status"; form.before(el); }
  el.replaceChildren();
  const label = document.createElement("span"); label.textContent = text; el.append(label);
  if (progress !== null && Number.isFinite(progress)) {
    const bar = document.createElement("progress"); bar.max = 1;
    bar.value = Math.max(0, Math.min(1, progress)); el.append(bar);
  }
}
async function sendMessage(text) {
  const clean = text.trim();
  if (!clean || busy) return;
  busy = true; addMessage("user", clean); addPoints(5);
  input.value = ""; input.style.height = "auto";
  const button = form.querySelector("button"); button.disabled = true;
  try {
    const candidate = detectMemoryCandidate(clean);
    if (candidate?.text) {
      await saveMemory(candidate.text, candidate.source);
      addMessage("assistant", candidate.source === "manual"
        ? "覚えておくね！設定の「記憶管理」から確認・編集・削除できるよ。"
        : "大切そうな情報として記憶に追加したよ。設定からいつでも確認・削除できるよ。");
    } else {
      setStatus("ポテちゃんのAIを準備しているよ…");
      const context = await memoryContext();
      const history = messages.filter(x => x.role === "user" || x.role === "assistant")
        .slice(0, -1).slice(-10)
        .map(x => ({ role: x.role === "assistant" ? "assistant" : "user", content: x.text }));
      const reply = await generateLocalReply(
        [...history, { role: "user", content: clean }],
        context,
        p => setStatus(p.text, p.progress)
      );
      addMessage("assistant", reply);
      const info = getRuntimeInfo();
      setStatus("ローカルAI準備完了 · " + (info.model || "モデル起動済み"));
    }
  } catch (error) {
    console.error(error);
    addMessage("assistant", "ごめんね、AIを起動できなかったよ。\\n" +
      (error?.message || "原因を確認できなかったよ") +
      "\\nWebGPU対応ブラウザーか、空き容量・通信環境を確認してみてね。");
    setStatus("AIを起動できませんでした");
  } finally {
    busy = false; button.disabled = false; input.focus();
  }
}
export function getMessages() { return [...messages]; }
export function getFavorites() { return [...favorites]; }
export function clearHistory() { messages = []; isFirstRun = false; save(); renderMessages(); }
export async function initChat() {
  renderMessages();
  setStatus("端末のWebGPUを確認中…");
  const device = await inspectDevice();
  setStatus(device.supported
    ? "WebGPU利用可能 · メッセージ送信時に端末に合うモデルを準備するよ"
    : device.reason);
  form.addEventListener("submit", e => { e.preventDefault(); sendMessage(input.value); });
  input.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(input.value); }
  });
  input.addEventListener("input", () => {
    input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 130) + "px";
  });
}
