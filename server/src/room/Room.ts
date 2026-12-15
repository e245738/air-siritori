import { Player } from '../player/Player.ts';
import { GameSettings } from '../game/GameSettings.ts';
export class Room {
    readonly number: string;
    private members: Player[] = [];
    private hostId: string;
    private settings = new GameSettings();
    constructor(number: string, host: Player) { this.number = number; this.hostId = host.id; this.add(host); }
    add(player: Player) { if (this.members.length >= 4)
        throw Error('満室です'); if (this.members.some(p => p.snapshot().color === player.snapshot().color))
        throw Error('色が重複しています'); this.members.push(player); }
    remove(id: string) { this.members = this.members.filter(p => p.id !== id); if (this.hostId === id)
        this.hostId = this.members[0]?.id ?? ''; }
    requireHost(id: string) { if (id !== this.hostId)
        throw Error('ホストのみ操作できます'); }
    changeSettings(id: string, value: unknown) { this.requireHost(id); this.settings.change(value); }
    changeProfile(id: string, value: unknown) { const p = this.members.find(p => p.id === id); if (!p)
        throw Error('参加者がいません'); const old = p.snapshot(); p.changeProfile(value); if (this.members.some(q => q !== p && q.snapshot().color === p.snapshot().color)) {
        p.changeProfile(old);
        throw Error('色が重複しています');
    } }
    startInfo(id: string) { this.requireHost(id); if (this.members.length < 2)
        throw Error('2人以上必要です'); return { players: [...this.members], settings: this.settings.copy() }; }
    get size() { return this.members.length; }
    snapshot() { return { number: this.number, hostId: this.hostId, players: this.members.map(p => p.snapshot()), settings: this.settings.snapshot() }; }
}
