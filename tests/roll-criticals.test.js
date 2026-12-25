import { expect, test, vi } from 'vitest'

// Same contract as the Loom's roll: `_evaluate` stores what `_evaluateTotal` returns
globalThis.Loom = {
  Roll: class {
    constructor() { this.dice = [{ gameSystem: 'mortal', results: [10, 10, 7, 2].map((result) => ({ result, active: true })) }] }
    async _evaluate() { this._total = this._evaluateTotal(); return this }
    _evaluateTotal() { return 3 }
    get total() { return this._total }
  },
  utils: { getProperty: (o, k) => o[k] }
}
for (const f of ['roll-formula', 'situational-modifiers', 'willpower-damage', 'increase-hunger', 'decrease-rage', 'apply-oblivion-stains', 'roll-message']) {
  vi.doMock(`../system/scripts/rolls/${f}.js`, () => new Proxy({}, { get: (_, k) => (k === 'then' ? undefined : vi.fn()), has: () => true }))
}
vi.doMock('../system/sockets/roll-prompt.js', () => ({ updateRollPrompt: vi.fn() }))

test('um par de 10 vale quatro sucessos, contado uma vez só', async () => {
  const { WOD5eRoll } = await import('../system/scripts/system-rolls.js')
  const roll = await new WOD5eRoll('4dm', {}, { system: 'mortal' })._evaluate()
  expect(roll.total).toBe(5) // 10, 10, 7 = 3 successes, +2 for the pair
})
