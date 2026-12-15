import { object, type Settings } from '../protocol.ts';
export class GameSettings {
    private value: Settings = { mode: 'normal', difficulty: 'normal', rounds: 2, drawSeconds: 30 };
    constructor(value?: unknown) { if (value !== undefined)
        this.change(value); }
    change(value: unknown) { const v = { ...this.value, ...object(value) }; if (!['normal', 'battle'].includes(v.mode) || !['easy', 'normal', 'hard'].includes(v.difficulty) || ![2, 3, 4].includes(v.rounds) || ![30, 45, 60].includes(v.drawSeconds))
        throw Error('設定値が不正です'); this.value = { mode: v.mode, difficulty: v.difficulty, rounds: v.rounds, drawSeconds: v.drawSeconds }; }
    snapshot() { return { ...this.value }; }
    copy() { return new GameSettings(this.value); }
}
