import type { WebSocketManager } from '../communication/WebSocketManager.ts';
import { RoomManager } from '../room/RoomManager.ts';
import type { Room } from '../room/Room.ts';
import { Player } from '../player/Player.ts';
import { GameProgress } from '../game/GameProgress.ts';
import { object, str, segment } from '../protocol.ts';
type Session = {
    player: Player;
    roomNumber?: string;
    gameId?: string;
};
export class GameManager {
    private sessions = new Map<string, Session>();
    private games = new Map<string, GameProgress>();
    private replayVotes = new Map<string, Set<string>>();
    private rates = new Map<string, {
        second: number;
        count: number;
    }>();
    private communication: Pick<WebSocketManager, 'send'>;
    private rooms: RoomManager;
    constructor(communication: Pick<WebSocketManager, 'send'>, rooms: RoomManager) { this.communication = communication; this.rooms = rooms; }
    private send(id: string, data: unknown) { this.communication.send(id, data); }
    private publishRoom(room: Room) { for (const [id, s] of this.sessions)
        if (s.roomNumber === room.number)
            this.send(id, { type: 'state', room: { ...room.snapshot(), game: null } }); }
    private publishGame(game: GameProgress) { for (const [id, s] of this.sessions)
        if (s.gameId === game.id)
            this.send(id, { type: 'state', room: { players: game.players.map(p => p.snapshot()), settings: game.settings.snapshot(), game: game.snapshot(s.player.id) } }); }
    private broadcast(game: GameProgress, data: unknown) { for (const [id, s] of this.sessions)
        if (s.gameId === game.id)
            this.send(id, data); }
    receive(id: string, raw: string) {
        try {
            const second = Math.floor(Date.now() / 1000);
            let rate = this.rates.get(id);
            if (!rate || rate.second !== second) {
                rate = { second, count: 0 };
                this.rates.set(id, rate);
            }
            if (++rate.count > 150)
                throw Error('送信頻度が高すぎます');
            const m = object(JSON.parse(raw));
            const type = str(m.type);
            if (type === 'createRoom' || type === 'joinRoom') {
                if (this.sessions.has(id))
                    throw Error('参加済みです');
                const player = new Player(m.profile);
                const room = type === 'createRoom' ? this.rooms.create(player) : this.rooms.join(str(m.roomNumber), player);
                this.sessions.set(id, { player, roomNumber: room.number });
                this.send(id, { type: 'joined', playerId: player.id });
                this.publishRoom(room);
                return;
            }
            const s = this.sessions.get(id);
            if (!s)
                throw Error('先に部屋に参加してください');
            if (type === 'leave') {
                this.disconnect(id);
                this.send(id, { type: 'left' });
                return;
            }
            if (s.roomNumber) {
                const room = this.rooms.find(s.roomNumber);
                switch (type) {
                    case 'settings':
                        room.changeSettings(s.player.id, m.settings);
                        break;
                    case 'profile':
                        room.changeProfile(s.player.id, m.profile);
                        break;
                    case 'start': {
                        const info = room.startInfo(s.player.id);
                        const game = new GameProgress(info.players, info.settings, () => this.publishGame(game));
                        this.games.set(game.id, game);
                        for (const session of this.sessions.values())
                            if (session.roomNumber === room.number) {
                                delete session.roomNumber;
                                session.gameId = game.id;
                            }
                        this.rooms.delete(room.number);
                        game.start();
                        return;
                    }
                    default: throw Error('部屋では操作できません');
                }
                this.publishRoom(room);
                return;
            }
            const game = this.games.get(s.gameId ?? '');
            if (!game)
                throw Error('ゲームがありません');
            if (m.gameId !== game.id)
                throw Error('ゲームIDが一致しません');
            const index = m.turnIndex;
            const playerId = s.player.id;
            switch (type) {
                case 'drawStart':
                    game.drawStart(playerId, index);
                    break;
                case 'drawEnd':
                    game.drawEnd(playerId, index);
                    break;
                case 'answer':
                    game.answer(playerId, index, str(m.answer));
                    break;
                case 'line': {
                    game.require(playerId, index, 'drawing');
                    const strokeId = str(m.strokeId);
                    if (!strokeId || strokeId.length > 80)
                        throw Error('不正な軌跡ID');
                    this.broadcast(game, { type: 'line', gameId: game.id, turnIndex: index, strokeId, segment: segment(m.segment) });
                    break;
                }
                case 'clear':
                    game.require(playerId, index, 'drawing');
                    this.broadcast(game, { type: 'clear', gameId: game.id, turnIndex: index });
                    break;
                case 'erase': {
                    game.require(playerId, index, 'drawing');
                    const strokeId = str(m.strokeId);
                    if (!strokeId || strokeId.length > 80)
                        throw Error('不正な軌跡ID');
                    this.broadcast(game, { type: 'erase', gameId: game.id, turnIndex: index, strokeId });
                    break;
                }
                case 'reaction': {
                    game.require(playerId, index, 'drawing', false);
                    const emoji = str(m.emoji);
                    if (!['👍', '👏', '❤️'].includes(emoji))
                        throw Error('不正なリアクション');
                    this.broadcast(game, { type: 'reaction', gameId: game.id, turnIndex: index, emoji, name: s.player.snapshot().name });
                    break;
                }
                case 'replay':
                    this.replay(game, playerId);
                    break;
                default: throw Error('未対応の操作');
            }
        }
        catch (e) {
            this.send(id, { type: 'error', message: e instanceof Error ? e.message : '処理に失敗しました' });
        }
    }
    private replay(game: GameProgress, playerId: string) { if (!game.finished)
        throw Error('終了後に操作してください'); let votes = this.replayVotes.get(game.id); if (!votes) {
        votes = new Set();
        this.replayVotes.set(game.id, votes);
    } votes.add(playerId); const members = [...this.sessions.entries()].filter(([, s]) => s.gameId === game.id); this.broadcast(game, { type: 'replayVotes', count: votes.size, total: members.length }); if (members.length < 2 || !members.every(([, s]) => votes.has(s.player.id)))
        return; const ordered = game.players.map(p => members.find(([, s]) => s.player.id === p.id)).filter((x): x is [
        string,
        Session
    ] => !!x); const room = this.rooms.create(ordered[0][1].player); room.changeSettings(ordered[0][1].player.id, game.settings.snapshot()); for (const [, s] of ordered.slice(1))
        room.add(s.player); for (const [, s] of ordered) {
        delete s.gameId;
        s.roomNumber = room.number;
    } this.games.delete(game.id); this.replayVotes.delete(game.id); this.publishRoom(room); }
    disconnect(id: string) { this.rates.delete(id); const s = this.sessions.get(id); if (!s)
        return; this.sessions.delete(id); if (s.roomNumber) {
        const room = this.rooms.leave(s.roomNumber, s.player.id);
        if (room.size)
            this.publishRoom(room);
        return;
    } const game = this.games.get(s.gameId ?? ''); if (!game)
        return; const remaining = [...this.sessions.entries()].filter(([, v]) => v.gameId === game.id); this.replayVotes.get(game.id)?.delete(s.player.id); if (!game.finished) {
        game.dispose();
        this.broadcast(game, { type: 'gameAborted', message: '参加者が退出したためゲームを終了しました' });
        for (const [cid] of remaining)
            this.sessions.delete(cid);
        this.games.delete(game.id);
        this.replayVotes.delete(game.id);
    }
    else if (!remaining.length) {
        this.games.delete(game.id);
        this.replayVotes.delete(game.id);
    }
    else
        this.broadcast(game, { type: 'notice', message: '参加者が退出しました' }); }
}
