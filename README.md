# air-siritori

空中絵しりとり

## フォルダ構成

```
frontend/   Vue 3 + TypeScript（MVVM）
  src/models/       モデル層
  src/viewmodels/   ビューモデル層
  src/views/        ビュー層
  tests/            Vitest
server/     Node.js + TypeScript + WebSocket
shared/     フロントとサーバーで共通のメッセージ型
docs/       設計書
```

## 作業の流れ（GitHub Flow）

1. 作業前に `main` を最新にする：`git switch main && git pull`
2. 作業ごとにブランチを作る：`git switch -c feature/lobby-screen`（バグ修正は `fix/...`）
3. コミットして push し、Pull Request を作る
4. 他のメンバーが確認してから `main` に merge する（`main` に直接 push しない）
5. ブランチは 1〜2 日以内に PR にする
