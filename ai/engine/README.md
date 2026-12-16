# ローカルAIエンジン

WebLLMを使い、WebGPU対応ブラウザー内でモデルを実行します。初回起動時にモデルをダウンロードし、ブラウザー側のキャッシュを利用します。

- APIキー不要
- 会話本文を外部AI APIへ送信しない
- 初回モデル取得にはインターネット接続が必要
- WebGPU非対応端末では動作しません
- モデルサイズ・対応状況は端末とWebLLMのリリースに依存します

モデル候補はnavigator.deviceMemoryとnavigator.hardwareConcurrencyによる簡易判定です。実際の動作可否はGPUドライバーや空きメモリにも左右されます。
