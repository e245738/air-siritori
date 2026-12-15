import { randomUUID } from 'node:crypto';
import { COLORS, SHAPES, object, str, type Profile } from '../protocol.ts';
export class Player {
    readonly id = randomUUID();
    private profile: Profile = { name: '', color: '', shape: '' };
    constructor(value: unknown) { this.changeProfile(value); }
    // プロフィールの値だけを管理する。
    changeProfile(value: unknown) { const p = object(value); const name = str(p.name).trim(), color = str(p.color), shape = str(p.shape); if (!name || [...name].length > 20 || !COLORS.includes(color) || !SHAPES.includes(shape))
        throw Error('プロフィールが不正です'); this.profile = { name, color, shape }; }
    snapshot() { return { id: this.id, ...this.profile }; }
}
