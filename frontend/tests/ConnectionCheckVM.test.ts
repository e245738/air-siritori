import { describe, expect, it } from 'vitest';
import { Communication } from '../src/models/Communication';
import { ConnectionCheckVM } from '../src/viewmodels/ConnectionCheckVM';
import { FakeSocket } from './fakeSocket';

// ビューモデルのテストの見本。
// ビューモデルは戻り値を受け取らないので、「依頼したあと、モデルの状態が変わったら
// computed の値も自動で変わるか」を確かめる。

function setup() {
  let socket!: FakeSocket;
  const communication = new Communication(() => (socket = new FakeSocket()));
  const vm = new ConnectionCheckVM(communication);
  return { vm, socket: () => socket };
}

describe('接続確認VM', () => {
  it('はじめは「つながっていません」', () => {
    const { vm } = setup();
    expect(vm.statusLabel.value).toBe('つながっていません');
    expect(vm.isConnected.value).toBe(false);
  });

  it('つなぐ → サーバーが開く と、表示が自動で「つながりました」に変わる', () => {
    const { vm, socket } = setup();
    vm.connect();
    expect(vm.statusLabel.value).toBe('つないでいます…');
    socket().open();
    expect(vm.statusLabel.value).toBe('つながりました');
    expect(vm.isConnected.value).toBe(true);
  });

  it('「試しに部屋を作る」で createRoom を送り、返事をログに残す', () => {
    const { vm, socket } = setup();
    vm.connect();
    socket().open();
    vm.tryCreateRoom();
    expect(JSON.parse(socket().sent[0]).type).toBe('createRoom');

    socket().receive({ type: 'joined', playerId: 'p1' });
    expect(vm.log.value[0]).toContain('p1');
  });
});
