import { describe, expect, it } from 'vitest';
import { Communication } from '../src/models/Communication';
import { FakeSocket } from './fakeSocket';

function setup() {
  let socket!: FakeSocket;
  const communication = new Communication(() => (socket = new FakeSocket()));
  communication.connect('ws://test');
  return { communication, socket };
}

describe('通信クラス', () => {
  it('つなぐと「つないでいます」になり、開いたら「つながった」になる', () => {
    const { communication, socket } = setup();
    expect(communication.state.status).toBe('connecting');
    socket.open();
    expect(communication.state.status).toBe('connected');
  });

  it('つながらなかったら error になり、理由が入る', () => {
    const { communication, socket } = setup();
    socket.fail();
    expect(communication.state.status).toBe('error');
    expect(communication.state.lastError).not.toBeNull();
  });

  it('メッセージをJSONにして送る', () => {
    const { communication, socket } = setup();
    socket.open();
    communication.send({ type: 'start' });
    expect(socket.sent).toEqual(['{"type":"start"}']);
  });

  it('つながる前は送らず、lastError に理由が入る', () => {
    const { communication, socket } = setup();
    communication.send({ type: 'start' });
    expect(socket.sent).toEqual([]);
    expect(communication.state.lastError).not.toBeNull();
  });

  it('届いたメッセージを、その type の受信先にだけ渡す', () => {
    const { communication, socket } = setup();
    const joined: string[] = [];
    let errors = 0;
    communication.on('joined', (m) => joined.push(m.playerId));
    communication.on('error', () => errors++);
    socket.open();
    socket.receive({ type: 'joined', playerId: 'p1' });
    expect(joined).toEqual(['p1']);
    expect(errors).toBe(0);
  });

  it('登録を解除したら、もう受け取らない', () => {
    const { communication, socket } = setup();
    const joined: string[] = [];
    const off = communication.on('joined', (m) => joined.push(m.playerId));
    off();
    socket.open();
    socket.receive({ type: 'joined', playerId: 'p1' });
    expect(joined).toEqual([]);
  });

  it('切ると disconnected に戻る', () => {
    const { communication, socket } = setup();
    socket.open();
    communication.disconnect();
    expect(communication.state.status).toBe('disconnected');
  });
});
