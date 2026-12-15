export type Settings = {
    mode: 'normal' | 'battle';
    difficulty: 'easy' | 'normal' | 'hard';
    rounds: 2 | 3 | 4;
    drawSeconds: 30 | 45 | 60;
};
export type Profile = {
    name: string;
    color: string;
    shape: string;
};
export type Phase = 'ready' | 'drawing' | 'answer' | 'finished';
export type Judgment = {
    ok: boolean;
    reason: string;
};
export const COLORS = ['#e76f51', '#3974c9', '#38a169', '#9b59b6', '#e5a329', '#d95691'];
export const SHAPES = ['●', '▲', '■', '♥', '★', '◆'];
export function object(value: unknown): Record<string, unknown> { if (!value || typeof value !== 'object' || Array.isArray(value))
    throw Error('不正なデータ'); return value as Record<string, unknown>; }
export function str(value: unknown): string { if (typeof value !== 'string')
    throw Error('文字列が必要です'); return value; }
export function segment(value: unknown) { const s = object(value); const point = (v: unknown) => { const p = object(v); if (typeof p.x !== 'number' || typeof p.y !== 'number' || !Number.isFinite(p.x) || !Number.isFinite(p.y) || Math.abs(p.x) > 10000 || Math.abs(p.y) > 10000)
    throw Error('不正な座標'); return { x: p.x, y: p.y }; }; return { from: point(s.from), to: point(s.to) }; }
