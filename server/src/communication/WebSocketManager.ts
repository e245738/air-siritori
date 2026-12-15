import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
export class WebSocketManager {
    private connections = new Map<string, WebSocket>();
    private receive: (id: string, data: string) => void = () => { };
    private disconnect: (id: string) => void = () => { };
    // ゲームの内容を知らず、登録された関数に通知するだけ。
    registerCallbacks(receive: (id: string, data: string) => void, disconnect: (id: string) => void) { this.receive = receive; this.disconnect = disconnect; }
    listen(server: Server) { const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 64 * 1024 }); wss.on('connection', (socket, req) => { const origin = req.headers.origin; const allowed = process.env.ALLOWED_ORIGIN; if (origin && origin !== allowed && origin !== `http://${req.headers.host}` && origin !== `https://${req.headers.host}`) {
        socket.close(1008, 'invalid origin');
        return;
    } const id = randomUUID(); this.connections.set(id, socket); socket.on('message', (data, binary) => { if (binary) {
        socket.close(1003);
        return;
    } this.receive(id, data.toString()); }); const close = () => { if (this.connections.delete(id))
        this.disconnect(id); }; socket.on('close', close); socket.on('error', () => { close(); socket.terminate(); }); this.send(id, { type: 'connected' }); }); return wss; }
    send(id: string, data: unknown) { const s = this.connections.get(id); if (s?.readyState === WebSocket.OPEN) {
        if (s.bufferedAmount > 1024 * 1024) {
            s.terminate();
            return;
        }
        s.send(JSON.stringify(data));
    } }
}
