import { computed, ref } from 'vue';
import type { Communication } from '../models/Communication';

// 接続確認VM（動作確認用。本番の画面ができたら消してよい）
// MVVM の書き方の見本も兼ねている：
// - UI の状態（入力中のURL、受信ログ）だけを ref で持つ
// - モデルの状態は computed で参照する（自分ではコピーしない）
// - 操作を受けたら、モデルに依頼するだけですぐに戻る

const DEFAULT_SERVER_URL = import.meta.env.VITE_SERVER_URL ?? 'ws://127.0.0.1:3000/ws';

const STATUS_LABELS = {
  disconnected: 'つながっていません',
  connecting: 'つないでいます…',
  connected: 'つながりました',
  error: 'つながりませんでした',
} as const;

export class ConnectionCheckVM {
  /** UIの状態：入力中のサーバーURL */
  readonly serverUrl = ref(DEFAULT_SERVER_URL);
  /** UIの状態：受け取ったメッセージの記録（新しい順、最大20件） */
  readonly log = ref<string[]>([]);

  /** モデルの状態を参照：接続状態の表示 */
  readonly statusLabel = computed(() => STATUS_LABELS[this.communication.state.status]);
  readonly isConnected = computed(() => this.communication.state.status === 'connected');
  readonly lastError = computed(() => this.communication.state.lastError);

  private readonly communication: Communication;

  constructor(communication: Communication) {
    this.communication = communication;
    communication.on('connected', () => this.record('connected：サーバーから接続の通知'));
    communication.on('joined', (m) => this.record(`joined：プレイヤーID ${m.playerId}`));
    communication.on('state', (m) => this.record(`state：部屋の状態（${m.room.players.length}人）`));
    communication.on('error', (m) => this.record(`error：${m.message}`));
  }

  // ビューから呼ばれる操作（ビューで分割代入しても this が外れないようにアロー関数にしている）

  readonly connect = (): void => {
    this.communication.connect(this.serverUrl.value);
  };

  readonly disconnect = (): void => {
    this.communication.disconnect();
  };

  /** 試しに部屋を作る（サーバーとの通信の確認用） */
  readonly tryCreateRoom = (): void => {
    this.communication.send({
      type: 'createRoom',
      profile: { name: 'テスト', color: '#3974c9', shape: '●' },
    });
  };

  private record(line: string): void {
    this.log.value = [line, ...this.log.value].slice(0, 20);
  }
}
