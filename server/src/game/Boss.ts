export class Boss {
    readonly maxHP: number;
    private currentHP: number;
    constructor(coefficient: number, players: number, rounds: number) { this.maxHP = coefficient * players * rounds; this.currentHP = this.maxHP; }
    applyDamage(damage: number) { if (!Number.isInteger(damage) || damage < 0)
        throw Error('不正なダメージ'); this.currentHP = Math.max(0, this.currentHP - damage); return this.currentHP; }
    get hp() { return this.currentHP; }
    defeated() { return this.currentHP === 0; }
}
