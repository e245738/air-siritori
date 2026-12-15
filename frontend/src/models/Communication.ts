import { reactive, readonly } from 'vue';
import type { ClientMessage, ServerMessage, ServerMessageOf, ServerMessageType } from '@shared/protocol';

// 通信クラス（モデル層）
// WebSocket でサーバーとつなぎ、メッセージを送る・受け取るだけを担当する。
// 受け取ったメッセージは、type ごとに登録された受信先に渡す（メッセージの中身は知らない）。
// 結果は戻り値ではなく、state（リアクティブな状態）の変化で知らせる。

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

/** テストで本物の WebSocket の代わりを渡せるように、使う部分だけを決めておく */
export type SocketLike = {
  readonly readyState: number;
  send(data: string): void;
  close(): void;
  onopen: ((event: Event) => void) | null;
  onclose: ((event: CloseEvent) => void) | null;
  onerror: ((event: Event) => void) | null;
  onmessage: ((event: MessageEvent) => void) | null;
};

export type SocketFactory = (url: string) => SocketLike;

type Receiver = (message: ServerMessage) => void;

const OPEN = 1; // WebSocket.OPEN と同じ値

export class Communication {
  private readonly writable = reactive({
    status: 'disconnected' as ConnectionStatus,
    /** 最後に起きた通信の問題（なければ null） */
    lastError: null as string | null,
  });

  /** 外からは読むだけ。ビューモデルはこれを computed で参照する */
  readonly state = readonly(this.writable);

  private socket: SocketLike | null = null;
  private readonly receivers = new Map<ServerMessageType, Set<Receiver>>();
  private readonly createSocket: SocketFactory;

  constructor(createSocket: SocketFactory = (url) => new WebSocket(url)) {
    this.createSocket = createSocket;
  }

  /** サーバーにつなぐ。すぐに戻り、つながったかどうかは state.status で分かる */
  connect(url: string): void {
    if (this.socket) return;
    this.writable.status = 'connecting';
    this.writable.lastError = null;

    const socket = this.createSocket(url);
    this.socket = socket;
    socket.onopen = () => {
      this.writable.status = 'connected';
    };
    socket.onerror = () => {
      this.writable.status = 'error';
      this.writable.lastError = 'サーバーにつながりませんでした';
    };
    socket.onclose = () => {
      this.socket = null;
      if (this.writable.status !== 'error') this.writable.status = 'disconnected';
    };
    socket.onmessage = (event) => this.deliver(event.data);
  }

  /** サーバーとの接続を切る */
  disconnect(): void {
    this.socket?.close();
  }

  /** メッセージを送る。つながっていなければ送らず、state.lastError に理由を入れる */
  send(message: ClientMessage): void {
    if (!this.socket || this.socket.readyState !== OPEN) {
      this.writable.lastError = 'サーバーにつながっていないため送れませんでした';
      return;
    }
    this.socket.send(JSON.stringify(message));
  }

  /**
   * 受信先を登録する。指定した type のメッセージが届くと receiver が呼ばれる。
   * 戻り値の関数を呼ぶと登録を解除できる。
   */
  on<T extends ServerMessageType>(type: T, receiver: (message: ServerMessageOf<T>) => void): () => void {
    let set = this.receivers.get(type);
    if (!set) {
      set = new Set();
      this.receivers.set(type, set);
    }
    const r = receiver as Receiver;
    set.add(r);
    return () => set.delete(r);
  }

  private deliver(raw: unknown): void {
    let message: ServerMessage;
    try {
      message = JSON.parse(String(raw)) as ServerMessage;
    } catch {
      this.writable.lastError = 'サーバーから読めないデータが届きました';
      return;
    }
    for (const receiver of this.receivers.get(message.type) ?? []) receiver(message);
  }
}
