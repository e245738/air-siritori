import type { SocketLike } from '../src/models/Communication';

// テスト用のにせ WebSocket。サーバーを起動しなくても通信クラスを試せる。
export class FakeSocket implements SocketLike {
  readyState = 0; // CONNECTING
  sent: string[] = [];
  onopen: ((event: Event) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;

  send(data: string): void {
    this.sent.push(data);
  }

  close(): void {
    this.readyState = 3; // CLOSED
    this.onclose?.({} as CloseEvent);
  }

  // ---- テストから操作するためのメソッド ----

  /** サーバーにつながったことにする */
  open(): void {
    this.readyState = 1; // OPEN
    this.onopen?.({} as Event);
  }

  /** サーバーからメッセージが届いたことにする */
  receive(message: unknown): void {
    this.onmessage?.({ data: JSON.stringify(message) } as MessageEvent);
  }

  /** 接続に失敗したことにする */
  fail(): void {
    this.onerror?.({} as Event);
    this.close();
  }
}
