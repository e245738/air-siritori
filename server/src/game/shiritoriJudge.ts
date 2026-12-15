import type { Turn } from './Turn.ts';
import type { Judgment } from '../protocol.ts';
const normalize = (s: string) => s.normalize('NFC').replaceAll('ぢ', 'じ').replaceAll('づ', 'ず');
const small = 'ゃゅょぁぃぅぇぉゎ';
export function firstSound(s: string) { const a = [...normalize(s)]; return a[1] && small.includes(a[1]) ? a.slice(0, 2).join('') : a[0] ?? ''; }
export function lastSound(s: string) { const a = [...normalize(s).replace(/ー+$/u, '')]; const last = a.at(-1) ?? ''; return last && small.includes(last) && a.length >= 2 ? a.slice(-2).join('') : last; }
export function validWord(s: string) { return /^[ぁ-ゖ][ぁ-ゖー]{0,39}$/u.test(s) && !!lastSound(s); }
export function referenceIndex(history: readonly Turn[]) { for (let i = history.length - 1; i >= 0; i--) {
    const a = history[i].answer;
    if (a && validWord(a) && lastSound(a) !== 'ん')
        return i;
} return -1; }
export function judgeShiritori(answer: string | null, history: readonly Turn[], initial: string): Judgment {
    if (!answer)
        return { ok: false, reason: '時間切れ・未回答' };
    if (!validWord(answer))
        return { ok: false, reason: 'ひらがなで入力してください' };
    if (lastSound(answer) === 'ん')
        return { ok: false, reason: '「ん」で終わった' };
    if (history.some(t => t.answer && normalize(t.answer) === normalize(answer)))
        return { ok: false, reason: '同じ言葉を使った' };
    const i = referenceIndex(history);
    const expected = i < 0 ? initial : lastSound(history[i].answer!);
    return firstSound(answer) === expected ? { ok: true, reason: 'つながった' } : { ok: false, reason: '文字がつながらなかった' };
}
