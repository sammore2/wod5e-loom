import { beforeEach, expect, test, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { applyDamage, applyTileChange, trackValue } from '../system/combat/combat-logic.js'
import { onTileAttribute, poolPaths, rollLootCheck, tileTests } from '../system/scripts/loom-tiles.js'

const clean = { max: 5, superficial: 0, aggravated: 0 }
const change = (track, delta, extra = {}) => applyTileChange(track, { delta, setTo: null, ...extra })

beforeEach(() => {
  const actor = { id: 'a1', type: 'mortal', system: {} }
  globalThis.Loom = {
    i18n: { localize: (k) => k, format: (k) => k },
    utils: { escapeHTML: (s) => s },
    actors: { get: (id) => (id === 'a1' ? actor : undefined) },
    chat: { post: vi.fn() },
    dispatchRoll: vi.fn(),
    api: { get: vi.fn(async () => ({ actorId: 'a1' })), put: vi.fn() }
  }
  globalThis.WOD5E = {
    Attributes: { getList: () => ({ dexterity: { label: 'Dex', type: 'physical' }, wits: { label: 'Wits', type: 'mental' }, strength: { label: 'Str', type: 'physical' }, stamina: { label: 'Sta', type: 'physical' }, resolve: { label: 'Res', type: 'mental' }, composure: { label: 'Com', type: 'social' } }) },
    Skills: { getList: () => ({ athletics: { label: 'Ath', type: 'physical' }, awareness: { label: 'Awa', type: 'mental' }, survival: { label: 'Sur', type: 'physical' }, larceny: { label: 'Lar', type: 'physical' }, stealth: { label: 'Ste', type: 'physical' } }) },
    api: { RollFromDataset: vi.fn(async () => ({ total: 3 })), getBasicDice: vi.fn(async () => 5) }
  }
})

test('dano do tile vira superficial, transborda para agravado e vampiro sofre metade', () => {
  expect(change(clean, -3)).toEqual({ superficial: 3, aggravated: 0 })
  expect(change(clean, -3, { halve: true })).toEqual({ superficial: 2, aggravated: 0 })
  expect(change({ ...clean, superficial: 4 }, -3)).toEqual({ superficial: 3, aggravated: 2 })
  expect(applyDamage(clean, 3, true, true)).toEqual({ superficial: 0, aggravated: 3 })
})

test('cura, valor fixo e caixas específicas', () => {
  expect(change({ max: 5, superficial: 1, aggravated: 2 }, 3)).toEqual({ superficial: 0, aggravated: 2 })
  expect(applyTileChange(clean, { delta: -5, setTo: 0 })).toEqual({ superficial: 0, aggravated: 5 })
  expect(change(clean, 2, { field: 'aggravated' })).toEqual({ superficial: 0, aggravated: 2 })
  expect(change({ max: 5, superficial: 0, aggravated: 3 }, -1, { field: 'aggravated' })).toEqual({ superficial: 0, aggravated: 2 })
})

test('só a trilha cheia de agravado chega a zero (criatura caída)', () => {
  expect(trackValue({ max: 5, superficial: 5, aggravated: 0 })).toBe(2.5)
  expect(trackValue({ max: 5, superficial: 0, aggravated: 5 })).toBe(0)
})

test('o gancho grava no token sem vínculo e deixa outros atributos para o Loom', async () => {
  Loom.api.get = vi.fn(async () => ({ actorId: 'a1', name: 'X', systemData: { health: { ...clean } } }))
  expect(onTileAttribute({ castId: 'c1', actorId: '', attribute: 'health', delta: -2, setTo: null })).toBe(false)
  await vi.waitFor(() => expect(Loom.chat.post).toHaveBeenCalled())
  expect(Loom.api.put).toHaveBeenCalledWith('/cast/c1', { systemData: { health: { superficial: 2, aggravated: 0, value: 4 } } })
  expect(onTileAttribute({ castId: 'c1', actorId: '', attribute: 'hunger.value', delta: 1, setTo: null })).toBeUndefined()
})

test('teste de tile compara sucessos com a dificuldade; cancelar mantém o card aberto', async () => {
  const ask = { testId: 'pool:dodge', tokenId: 'c1', difficulty: 3, tag: 'x' }
  expect(await tileTests.roll(ask)).toEqual({ passed: true, total: 3 })
  expect(await tileTests.roll({ ...ask, difficulty: 4 })).toEqual({ passed: false, total: 3 })
  expect(await tileTests.roll({ ...ask, testId: 'passive:notice' })).toEqual({ passed: false, total: 2 })
  WOD5E.api.RollFromDataset = vi.fn(async () => 'cancel')
  expect(await tileTests.roll(ask)).toBe(false)
})

test('SPC usa a parada excepcional ou a padrão', () => {
  const spc = { type: 'spc', system: { exceptionaldicepools: { athletics: { value: 6 } } } }
  expect(poolPaths(spc, ['dexterity', 'athletics'])).toEqual(['exceptionaldicepools.athletics.value'])
  expect(poolPaths(spc, ['dexterity', 'larceny'])).toEqual(['standarddicepools.physical.value'])
})

test('a tranca recebe os sucessos com a etiqueta', async () => {
  expect(await rollLootCheck('a1', 'pick', 'tag1')).toBe(true)
  expect(Loom.dispatchRoll).toHaveBeenCalledWith(expect.objectContaining({ formula: '3', meta: expect.objectContaining({ lootCheck: 'tag1' }) }))
})

test('loot não tem moedas', () => {
  const { loot, itemTypes, actorTypes } = JSON.parse(readFileSync('ruleset.json', 'utf8'))
  expect(loot.coins).toEqual([])
  expect(loot.itemTypes.every((x) => itemTypes.includes(x))).toBe(true)
  expect([...loot.deathTypes, ...loot.partyTypes].every((x) => actorTypes.includes(x))).toBe(true)
})
