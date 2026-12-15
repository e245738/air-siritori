import { randomUUID, randomInt } from 'node:crypto';
import type { Player } from '../player/Player.ts';
import type { GameSettings } from './GameSettings.ts';
import { Turn } from './Turn.ts';
import { Boss } from './Boss.ts';
import { judgeShiritori, referenceIndex, validWord } from './shiritoriJudge.ts';
import type { Phase } from '../protocol.ts';
export class GameProgress {
    readonly id = randomUUID();
    readonly initial: string;
    readonly players: readonly Player[];
    readonly settings: GameSettings;
    readonly boss: Boss | null;
    private turns: Turn[] = [];
    private state: 'before' | 'playing' | 'result' = 'before';
    private timer: ReturnType<typeof setTimeout> | null = null;
    private generation = 0;
    private notify: () => void;
    constructor(players: readonly Player[], settings: GameSettings, notify: () => void, initial?: string) { if (players.length < 2 || players.length > 4)
        throw Error('人数が不正です'); this.players = [...players]; this.settings = settings.copy(); this.notify = notify; const chars = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろ'; this.initial = initial ?? chars[randomInt(chars.length)]; const s = this.settings.snapshot(); this.boss = s.mode === 'battle' ? new Boss({ easy: 2, normal: 3, hard: 4 }[s.difficulty], players.length, s.rounds) : null; }
    get finished() { return this.state === 'result'; }
    get totalTurns() { return this.players.length * this.settings.snapshot().rounds; }
    get current() { return this.state === 'playing' ? this.turns.at(-1) : undefined; }
    start() { if (this.state !== 'before')
        throw Error('開始済み'); this.state = 'playing'; this.next(); }
    private next() { const i = this.turns.length; this.turns.push(new Turn(i, this.players[i % this.players.length].id, referenceIndex(this.turns))); this.notify(); }
    private cancelTimer() { this.generation++; if (this.timer)
        clearTimeout(this.timer); this.timer = null; }
    private schedule(seconds: number, action: () => void) { this.cancelTimer(); const g = this.generation; const deadline = Date.now() + seconds * 1000; this.timer = setTimeout(() => { if (g === this.generation)
        action(); }, seconds * 1000); return deadline; }
    require(id: string, index: unknown, phase: Phase, drawer = true) { const t = this.current; if (!t || index !== t.index || t.phase !== phase || !this.players.some(p => p.id === id) || (drawer ? t.drawerId !== id : t.drawerId === id))
        throw Error('今はその操作ができません'); if (t.deadline !== null && Date.now() >= t.deadline)
        throw Error('時間切れです'); return t; }
    drawStart(id: string, index: unknown) { const t = this.require(id, index, 'ready'); t.startDrawing(this.schedule(this.settings.snapshot().drawSeconds, () => this.beginAnswer())); this.notify(); }
    drawEnd(id: string, index: unknown) { this.require(id, index, 'drawing'); this.beginAnswer(); }
    private beginAnswer() { const t = this.current; if (t?.phase !== 'drawing')
        return; t.startAnswer(this.schedule(30, () => this.commit(null))); this.notify(); }
    answer(id: string, index: unknown, word: string) { this.require(id, index, 'answer'); const a = word.normalize('NFC').trim(); if (!validWord(a))
        throw Error('ひらがなで入力してください'); this.commit(a); }
    private commit(answer: string | null) { const t = this.current; if (t?.phase !== 'answer')
        return; this.cancelTimer(); t.finish(answer, judgeShiritori(answer, this.turns.slice(0, -1), this.initial)); if (this.turns.length === this.totalTurns) {
        this.state = 'result';
        if (this.boss)
            for (const h of this.turns)
                this.boss.applyDamage(h.judgment?.ok ? [...(h.answer ?? '')].length : 0);
        this.notify();
    }
    else
        this.next(); }
    dispose() { this.cancelTimer(); }
    snapshot(id: string) {
        if (!this.players.some(p => p.id === id))
            throw Error('参加者ではありません');
        const t = this.current;
        const base = { gameId: this.id, phase: this.finished ? 'result' : t?.phase ?? 'ready', turnIndex: t?.index ?? this.turns.length, totalTurns: this.totalTurns, drawerId: t?.drawerId ?? null, deadline: t?.deadline ?? null, maxHP: this.boss?.maxHP ?? null };
        if (this.finished) {
            let hp = this.boss?.maxHP ?? 0;
            return { ...base, results: this.turns.map(h => { const damage = this.boss && h.judgment?.ok ? [...(h.answer ?? '')].length : 0; hp = Math.max(0, hp - damage); return { index: h.index, playerId: h.drawerId, name: this.players.find(p => p.id === h.drawerId)?.snapshot().name, answer: h.answer ?? '', judgment: h.judgment, damage, hp: this.boss ? hp : null }; }), bossHP: this.boss?.hp ?? null, defeated: this.boss?.defeated() ?? null };
        }
        const ref = t?.referenceIndex ?? -1;
        const history = this.turns.slice(0, -1);
        const indices = [...new Set([ref, ...history.slice(-2).map(h => h.index)])].filter(i => i >= 0).sort((a, b) => a - b);
        const isDrawer = t?.drawerId === id;
        return { ...base, initial: ref < 0 ? this.initial : null, referenceIndex: ref, skipPrevious: history.length > 0 && ref !== history.length - 1, previous: indices.map(i => ({ index: i, playerId: history[i].drawerId, ...(isDrawer ? { length: [...(history[i].answer ?? '')].length } : {}) })) };
    }
}
