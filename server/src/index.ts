import { createServer } from 'node:http';
import { WebSocketManager } from './communication/WebSocketManager.ts';
import { RoomManager } from './room/RoomManager.ts';
import { GameManager } from './application/GameManager.ts';
const server = createServer((req, res) => { if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ ok: true }));
}
else
    res.writeHead(404).end(); });
const communication = new WebSocketManager();
const rooms = new RoomManager();
const games = new GameManager(communication, rooms);
communication.registerCallbacks((id, data) => games.receive(id, data), id => games.disconnect(id));
communication.listen(server);
const port = Number(process.env.PORT ?? 3000);
server.listen(port, process.env.HOST ?? '127.0.0.1', () => console.log(`WebSocket: ws://${process.env.HOST ?? '127.0.0.1'}:${port}/ws`));
