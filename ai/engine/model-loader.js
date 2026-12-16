import { storage } from "../../assets/js/storage.js";
const MODEL_CANDIDATES = { light: "Qwen2.5-0.5B-Instruct-q4f32_1-MLC", standard: "Qwen2.5-1.5B-Instruct-q4f32_1-MLC" };
let enginePromise;
export function chooseModel() {
  const memory = Number(navigator.deviceMemory || 4), cores = Number(navigator.hardwareConcurrency || 4), gpu = Boolean(navigator.gpu);
  if (!gpu) return { id: null, reason: "このブラウザーではWebGPUが利用できないよ。" };
  return memory >= 8 && cores >= 8 ? { id: MODEL_CANDIDATES.standard, tier: "standard" } : { id: MODEL_CANDIDATES.light, tier: "light" };
}
export async function loadLocalModel(onProgress = () => {}) {
  if (enginePromise) return enginePromise;
  const choice = chooseModel();
  if (!choice.id) throw new Error(choice.reason);
  enginePromise = (async () => {
    onProgress({ text: "AIエンジンを準備中..." });
    const { CreateMLCEngine } = await import("https://esm.run/@mlc-ai/web-llm");
    const engine = await CreateMLCEngine(choice.id, { initProgressCallback: p => onProgress({ text: p.text || "モデルを準備中...", progress: Number(p.progress || 0) }) });
    storage.set("ai-model", choice.id);
    return { engine, model: choice.id, tier: choice.tier };
  })().catch(error => { enginePromise = null; throw error; });
  return enginePromise;
}
export async function generateLocalReply(messages, memoryText = "", onProgress = () => {}) {
  const { engine } = await loadLocalModel(onProgress);
  const system = [
    "あなたはポテちゃん。明るく好奇心旺盛な、親しみやすい日本語の会話相手です。",
    "一人称は「ポテちゃん」。相手に合わせて自然な日本語で答えます。",
    "学習では答えだけでなく、理解できるように順序立てて説明します。",
    "分からないことを知っているふりをせず、不確かな場合はそう伝えます。",
    "危険な行為を促さず、安全を優先します。長すぎず、会話しやすい返事にします。",
    memoryText ? "会話の参考になる保存済みメモ：\n" + memoryText : ""
  ].filter(Boolean).join("\n");
  const result = await engine.chat.completions.create({ messages: [{ role: "system", content: system }, ...messages.slice(-12)], temperature: 0.7, max_tokens: 700 });
  return result.choices?.[0]?.message?.content?.trim() || "うーん、うまく言葉にできなかったよ。もう一度聞いてみてね！";
}
