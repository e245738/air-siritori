import { randomInt } from 'node:crypto';
import { Room } from './Room.ts';
import type { Player } from '../player/Player.ts';
export class RoomManager {
    private rooms = new Map<string, Room>();
    create(host: Player) { if (this.rooms.size >= 9000)
        throw Error('部屋数の上限です'); let number: string; do {
        number = String(randomInt(1000, 10000));
    } while (this.rooms.has(number)); const room = new Room(number, host); this.rooms.set(number, room); return room; }
    find(number: string) { const room = this.rooms.get(number); if (!room)
        throw Error('部屋が見つかりません'); return room; }
    join(number: string, p: Player) { const room = this.find(number); room.add(p); return room; }
    leave(number: string, id: string) { const room = this.find(number); room.remove(id); if (!room.size)
        this.delete(number); return room; }
    delete(number: string) { this.rooms.delete(number); }
}
