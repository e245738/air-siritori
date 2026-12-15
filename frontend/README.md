# frontend

Vue 3 + TypeScript のフロントエンド（MVVM構成）。

## 起動のしかた

はじめて使うとき（またはpackage.jsonが変わったとき）だけ：

```sh
cd frontend
npm install
```

開発用サーバーを起動する：

```sh
npm run dev
```

ブラウザで http://localhost:5173 を開く。

### サーバーとつないで試す

別のターミナルでサーバーを起動する。フロントは別のアドレス（localhost:5173）から接続するので、`ALLOWED_ORIGIN` を付ける。

```sh
cd server
npm install
ALLOWED_ORIGIN=http://localhost:5173 npm run dev
```

接続確認画面で「つなぐ」→「試しに部屋を作る」を押し、`joined` と `state` が届けば成功。

接続先を変えたいときは、`frontend/.env.local` に `VITE_SERVER_URL=ws://...` と書く（このファイルはGitに入れない）。

## よく使うコマンド

| コマンド | 内容 |
|---|---|
| `npm run dev` | 開発用サーバーを起動（保存すると自動で画面が更新される） |
| `npm test` | テスト（Vitest）を実行 |
| `npm run test:watch` | 保存するたびにテストを実行 |
| `npm run typecheck` | 型チェック |
| `npm run build` | 型チェックして、公開用のファイルを dist/ に作る |

PRを出す前に `npm test` と `npm run typecheck` が通ることを確認する。

## フォルダ

| フォルダ | 内容 |
|---|---|
| `src/models/` | モデル層：通信クラス、部屋状態クラス、ゲーム状態クラス、カメラ・手の認識・軌跡管理など |
| `src/viewmodels/` | ビューモデル層：アプリVM、ロビーVM、お絵かきVM、結果VM、チュートリアルVM |
| `src/views/` | ビュー層：各画面の Vue コンポーネント、軌跡表示クラス |
| `src/main.ts` | 組み立て場所：モデル → ビューモデルの順に作り、ビューにはビューモデルだけを渡す |
| `tests/` | Vitest によるテスト |

サーバーとのメッセージの型は `../shared/protocol.ts` にあり、`@shared/protocol` で読み込める。

## MVVMのルール

- 依存の方向は ビュー → ビューモデル → モデル の一方向。
- ビューは、ビューモデルの状態を表示し、操作をビューモデルに伝えるだけ。
- ビューモデルは、UIの状態だけを `ref` で持つ。モデルの状態は `computed` で参照する。
- モデルは状態をリアクティブ（`reactive`）に持つ。依頼を受けたらすぐに戻り、結果は戻り値ではなく状態の変化で知らせる。

## 今あるもの

| ファイル | 内容 |
|---|---|
| `src/models/Communication.ts` | 通信クラス。接続・切断・送信と、届いたメッセージを type ごとの受信先に渡す |
| `src/viewmodels/ConnectionCheckVM.ts` | 接続確認VM（動作確認用・書き方の見本） |
| `src/views/ConnectionCheckView.vue` | 接続確認画面（動作確認用） |
| `tests/Communication.test.ts`, `tests/ConnectionCheckVM.test.ts` | テストの見本（にせのWebSocketを使うので、サーバーなしで動く） |

接続確認VM・接続確認画面は、本番の画面ができたら消してよい。
