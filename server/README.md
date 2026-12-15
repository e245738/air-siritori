# 空中絵しりとり サーバー実装案

詳細設計書_Map表記削除版の9クラス＋しりとり判定モジュールに対応。Node.js 22.16以上、TypeScript、ws。既存GitHubの内容は未確認。既存serverを置換する前に差分を確認すること。

## 起動

```sh
npm install
npm run typecheck
npm test
npm run dev
```

`ws://127.0.0.1:3000/ws`、HTTP `/health`。別オリジンのフロントを使う場合は `ALLOWED_ORIGIN=http://localhost:5173 npm run dev`。LANで試す場合は `HOST=0.0.0.0` とし、許可オリジンも設定する。HTTPS/WSSの本番運用は別途設定する。フロント配信は行わない。

## 担当

A: communication/WebSocketManager.ts、application/GameManager.ts、protocol.ts、index.ts。
B: room/RoomManager.ts、room/Room.ts、player/Player.ts、game/GameSettings.ts、game/Boss.ts。
C: game/GameProgress.ts、game/Turn.ts、game/shiritoriJudge.ts。

## 通信仕様（暫定）

JSONテキスト。クライアントのプレイヤーIDは信用せず、接続IDから特定する。ゲーム開始後の全操作にはサーバーが通知した gameId を含める。ターン操作には turnIndex（0始まり）も必須。

| type | 追加フィールド | 内容 |
|---|---|---|
| createRoom | profile: {name,color,shape} | 部屋作成 |
| joinRoom | roomNumber, profile | 入室 |
| profile | profile | プロフィール変更 |
| settings | settings: {mode,difficulty,rounds,drawSeconds} | ホストのみ、部分変更可 |
| start | なし | ホストのみ、2〜4人 |
| drawStart / drawEnd | gameId, turnIndex | 描画者のみ |
| line | gameId, turnIndex, strokeId, segment: {from:{x,y},to:{x,y}} | 軌跡中継 |
| erase | gameId, turnIndex, strokeId | 軌跡単位の削除 |
| clear | gameId, turnIndex | 全消去 |
| answer | gameId, turnIndex, answer | 描画者のみ |
| reaction | gameId, turnIndex, emoji | 観戦者のみ |
| replay | gameId | 結果画面から再プレイ投票 |
| leave | なし | 退出 |

mode: normal/battle、difficulty: easy/normal/hard、rounds: 2/3/4、drawSeconds: 30/45/60。色と形は protocol.ts の定数を使用。

サーバー通知: connected、joined(playerId)、state(room)、line、erase、clear、reaction、replayVotes、notice、gameAborted、left、error(message)。stateのroomはマッチング時にnumber/hostId/players/settings/game(null)、開始後はplayers/settings/game。gameにはgameId/phase/turnIndex/totalTurns/drawerId/deadline/maxHP、進行中はinitial/referenceIndex/skipPrevious/previous、終了時はresults/bossHP/defeated。deadlineはUnixミリ秒。previousは軌跡ではなくターン番号などのメタデータ。回答文字数は現在の描画者にだけ通知する。

軌跡はサーバーに保存しない。全クライアントがline/erase/clearを受け取り、gameId/turnIndex/strokeIdで保存・更新する。送信者にも中継するので二重描画に注意。旧クライアントのlines付きstateとは互換ではない。フロント側で対応が必要。

## 設計上の決定・未確認事項

- 回答時間は基本設計書の30秒を採用（旧試作の15秒ではない）。HPは全ターン終了時に計算する。
- 「ん」・未回答は参照元から除外する。誤答でも表記が有効なら次の基準にする。名詞・実在語・外来語の辞書判定は未実装。40文字上限は暫定。
- 途中切断はゲーム中止、再接続復元なし。終了後は残存者全員の再プレイ同意で新しい部屋を生成。結果は参加者が退出するまで保持。準備状態の放置タイムアウトなし。これらは暫定仕様。
- 通信形式、軌跡ID、消去単位、座標系、送信頻度はフロント担当と合意する必要がある。現在は1線分ずつ中継、毎秒150メッセージ制限。敵キャラクターの種類は未選定。
- Node.js 22.16で単体・模擬通信テスト5件成功。wsが実行環境にないため実WebSocket接続・全体型チェック・フロント結合は未確認。

## Git

既存リポジトリのクローン内で作業ブランチを作り、serverフォルダの差分を確認してからコミットする。既存の旧クラスを削除するかどうかはチームで確認。mainへの直接pushや強制pushはしない。
