import { storage } from "../../assets/js/storage.js";

const MODELS = {
  compact: "Llama-3.2-1B-Instruct-q4f16_1-MLC",
  fallback: "Qwen2.5-0.5B-Instruct-q4f16_1-MLC",
  standard: "Qwen2.5-1.5B-Instruct-q4f16_1-MLC"
};

let enginePromise = null;
let runtimeInfo = { status: "not-loaded", model: null, tier: null, gpu: null };

export async function inspectDevice() {
  if (!("gpu" in navigator) || !navigator.gpu) {
    return { supported: false, reason: "このブラウザーではWebGPUが使えないよ。WebGPU対応ブラウザーで開いてね。" };
  }
  try {
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) return { supported: false, reason: "GPUアダプターを取得できなかったよ。" };
    const memory = Number(navigator.deviceMemory || 4);
    const cores = Number(navigator.hardwareConcurrency || 4);
    const maxBuffer = Number(adapter.limits?.maxBufferSize || 0);
    let tier = "compact";
    let id = MODELS.compact;
    if (memory >= 8 && cores >= 6 && maxBuffer >= 1_500_000_000) {
      tier = "standard";
      id = MODELS.standard;
    }
    return {
      supported: true, id, tier, memory, cores, maxBuffer,
      adapter: adapter.info?.description || adapter.info?.device || "WebGPU対応GPU"
    };
  } catch (error) {
    return { supported: false, reason: "GPUの確認に失敗したよ: " + (error?.message || error) };
  }
}

export function getRuntimeInfo() {
  return { ...runtimeInfo };
}

export async function loadLocalModel(onProgress = () => {}) {
  if (enginePromise) return enginePromise;
  enginePromise = (async () => {
    const device = await inspectDevice();
    if (!device.supported) throw new Error(device.reason);

    onProgress({ text: "端末に合うAIモデルを選んでいるよ…" });
    const webllm = await import("https://esm.run/@mlc-ai/web-llm");
    const available = new Set(webllm.prebuiltAppConfig.model_list.map(item => item.model_id));
    const attempts = [device.id, MODELS.compact, MODELS.fallback]
      .filter((id, index, all) => available.has(id) && all.indexOf(id) === index);

    if (!attempts.length) throw new Error("利用できるモデルがWebLLMの一覧に見つからなかったよ。");

    let lastError;
    for (const modelId of attempts) {
      try {
        onProgress({ text: "AIモデルを読み込み中: " + modelId });
        const engine = await webllm.CreateMLCEngine(modelId, {
          initProgressCallback: progress => onProgress({
            text: progress.text || "モデルを準備中…",
            progress: Number(progress.progress || 0)
          })
        });
        const tier = modelId === MODELS.standard ? "standard" :
          modelId === MODELS.fallback ? "fallback" : "compact";
        storage.set("ai-model", modelId);
        runtimeInfo = { status: "ready", model: modelId, tier, gpu: device.adapter };
        onProgress({ text: "ポテちゃんAIの準備ができたよ！", progress: 1 });
        return { engine, model: modelId, tier, device };
      } catch (error) {
        lastError = error;
        console.warn("Model load failed:", modelId, error);
        onProgress({ text: "このモデルは起動できなかったので、軽いモデルを試しているよ…" });
      }
    }
    throw new Error("対応モデルを読み込めなかったよ。空き容量・通信環境・WebGPU対応を確認してね。 " + (lastError?.message || ""));
  })().catch(error => {
    enginePromise = null;
    runtimeInfo = { status: "error", model: null, tier: null, gpu: null, error: error.message };
    throw error;
  });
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
    memoryText ? "会話の参考になる保存済みメモ：\\n" + memoryText : ""
  ].filter(Boolean).join("\\n");
  const result = await engine.chat.completions.create({
    messages: [{ role: "system", content: system }, ...messages.slice(-12)],
    temperature: 0.7,
    max_tokens: 700
  });
  return result.choices?.[0]?.message?.content?.trim() ||
    "うーん、うまく言葉にできなかったよ。もう一度聞いてみてね！";
}
