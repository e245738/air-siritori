import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Player } from '../src/player/Player.ts';
import { GameSettings } from '../src/game/GameSettings.ts';
import { GameProgress } from '../src/game/GameProgress.ts';
import { RoomManager } from '../src/room/RoomManager.ts';
import { GameManager } from '../src/application/GameManager.ts';
import { judgeShiritori, lastSound } from '../src/game/shiritoriJudge.ts';
import { Turn } from '../src/game/Turn.ts';
import { COLORS } from '../src/protocol.ts';
const profile = (i: number) => ({ name: `P${i}`, color: COLORS[i], shape: '●' });
const players = () => [new Player(profile(0)), new Player(profile(1))];
test('部屋のホスト権限・色重複・設定', () => { const [a, b] = players(); const rm = new RoomManager(); const r = rm.create(a); assert.throws(() => r.startInfo(a.id)); assert.throws(() => r.add(new Player(profile(0)))); r.add(b); assert.throws(() => r.startInfo(b.id)); r.changeSettings(a.id, { rounds: 3 }); assert.equal(r.startInfo(a.id).settings.snapshot().rounds, 3); r.remove(a.id); assert.equal(r.snapshot().hostId, b.id); });
test('しりとり判定・ん・長音・重複', () => { const t = new Turn(0, 'p', -1); t.finish('りんご', { ok: true, reason: '' }); assert.equal(judgeShiritori('ごりら', [t], 'り').ok, true); assert.equal(judgeShiritori('ごはん', [t], 'り').ok, false); assert.equal(judgeShiritori('りんご', [t], 'り').ok, false); assert.equal(lastSound('こーひー'), 'ひ'); assert.equal(lastSound('いしゃ'), 'しゃ'); });
test('4ターン・回答非公開・戦闘結果', () => { const p = players(); const g = new GameProgress(p, new GameSettings({ mode: 'battle', difficulty: 'easy' }), () => { }, 'り'); try {
    g.start();
    assert.throws(() => g.drawStart(p[1].id, 0));
    for (const [i, w] of ['りんご', 'ごりら', 'らっぱ', 'ぱんだ'].entries()) {
        const id = p[i % 2].id;
        g.drawStart(id, i);
        g.drawEnd(id, i);
        assert.throws(() => g.answer(id, i, 'abc'));
        g.answer(id, i, w);
        if (i < 3) {
            assert.equal('results' in g.snapshot(p[0].id), false);
            assert.equal(g.boss?.hp, 8);
        }
    }
    assert.equal(g.finished, true);
    assert.equal(g.boss?.hp, 0);
    assert.equal(g.snapshot(p[0].id).phase, 'result');
}
finally {
    g.dispose();
} });
test('通信振り分け・ゲームID・軌跡中継・切断', () => { const out: {
    id: string;
    data: any;
}[] = []; const gm = new GameManager({ send: (id, data) => out.push({ id, data }) }, new RoomManager()); const send = (id: string, m: unknown) => gm.receive(id, JSON.stringify(m)); send('a', { type: 'createRoom', profile: profile(0) }); const number = out.at(-1)!.data.room.number; send('b', { type: 'joinRoom', roomNumber: number, profile: profile(1) }); send('a', { type: 'start' }); const gameId = out.at(-1)!.data.room.game.gameId; send('a', { type: 'drawStart', gameId, turnIndex: 0 }); send('b', { type: 'line', gameId, turnIndex: 0 }); assert.equal(out.at(-1)!.data.type, 'error'); send('a', { type: 'line', gameId, turnIndex: 0, strokeId: 's', segment: { from: { x: 0, y: 0 }, to: { x: 1, y: 1 } } }); assert.equal(out.at(-1)!.data.type, 'line'); gm.disconnect('a'); assert.equal(out.at(-1)!.data.type, 'gameAborted'); });
test('タイマー世代管理・描画と回答の時間切れ', (t) => { t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 0 }); const p = players(); const g = new GameProgress(p, new GameSettings(), () => { }, 'り'); try {
    g.start();
    g.drawStart(p[0].id, 0);
    t.mock.timers.tick(30000);
    assert.equal(g.current?.phase, 'answer');
    t.mock.timers.tick(30000);
    assert.equal(g.current?.index, 1);
    g.drawStart(p[1].id, 1);
    g.drawEnd(p[1].id, 1);
    g.answer(p[1].id, 1, 'りんご');
    t.mock.timers.tick(30000);
    assert.equal(g.current?.index, 2);
    assert.equal(g.current?.phase, 'ready');
}
finally {
    g.dispose();
} });
