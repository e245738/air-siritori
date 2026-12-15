import type { Phase, Judgment } from '../protocol.ts';
export class Turn {
    readonly index: number;
    readonly drawerId: string;
    readonly referenceIndex: number;
    phase: Phase = 'ready';
    deadline: number | null = null;
    answer: string | null = null;
    judgment: Judgment | null = null;
    constructor(index: number, drawerId: string, referenceIndex: number) { this.index = index; this.drawerId = drawerId; this.referenceIndex = referenceIndex; }
    startDrawing(deadline: number) { this.phase = 'drawing'; this.deadline = deadline; }
    startAnswer(deadline: number) { this.phase = 'answer'; this.deadline = deadline; }
    finish(answer: string | null, judgment: Judgment) { this.answer = answer; this.judgment = judgment; this.phase = 'finished'; this.deadline = null; }
}
