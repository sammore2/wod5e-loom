// Loom 4: tests, damage and loot locks of active tiles, by the V5 rules.
import { applyDamage, applyTileChange, trackValue } from '../combat/combat-logic.js'

const t = (key, data) => (data ? Loom.i18n.format(key, data) : Loom.i18n.localize(key))

// Usual pools of the book for what a tile asks; the skill list below covers the rest
const POOLS = {
  dodge: ['dexterity', 'athletics'],
  notice: ['wits', 'awareness'],
  force: ['strength', 'athletics'],
  endure: ['stamina', 'survival'],
  pick: ['dexterity', 'larceny'],
  sneak: ['dexterity', 'stealth'],
  resist: ['resolve', 'composure']
}
const LOOT_POOLS = { pick: POOLS.pick, force: POOLS.force }

const kindOf = (key) => (WOD5E.Attributes.getList({})[key] ? 'attributes' : 'skills')
const definition = (key) => (kindOf(key) === 'attributes' ? WOD5E.Attributes : WOD5E.Skills).getList({})[key]
const categoryOf = (key) => definition(key).type
const labelOf = (key) => t(definition(key).label)
const poolLabel = (keys) => keys.map(labelOf).join(' + ')

/** Where the dice of a pool are. An SPC has no attributes or skills: its exceptional pool, else the standard one. */
export function poolPaths(actor, keys) {
  if (actor.type !== 'spc') return keys.map((key) => `${kindOf(key)}.${key}.value`)
  const skill = keys.find((key) => kindOf(key) === 'skills')
  if (skill && actor.system?.exceptionaldicepools?.[skill]?.value > 0) return [`exceptionaldicepools.${skill}.value`]
  return [`standarddicepools.${categoryOf(skill ?? keys[0])}.value`]
}

function rollPool(actor, keys, label) {
  return WOD5E.api.RollFromDataset({
    dataset: {
      label: label ?? poolLabel(keys),
      valuePaths: poolPaths(actor, keys).join(' '),
      selectors: keys.flatMap((key) => [kindOf(key), `${kindOf(key)}.${key}`, categoryOf(key)]).join(' ')
    },
    actor
  })
}

const isRoll = (roll) => typeof roll?.total === 'number'

export const tileTests = {
  // In V5 a difficulty is a number of successes
  get difficulty() {
    return { label: t('WOD5E.RollList.Difficulty'), default: 2 }
  },
  list() {
    return [
      ...Object.entries(POOLS).map(([id, keys]) => ({ id: `pool:${id}`, group: t('WOD5E.Tiles.Tests'), label: poolLabel(keys) })),
      { id: 'passive:notice', group: t('WOD5E.Tiles.TakeHalf'), label: poolLabel(POOLS.notice), passive: true },
      ...Object.keys(WOD5E.Skills.getList({})).map((key) => ({ id: `skill:${key}`, group: t('WOD5E.Tiles.ChooseAttribute'), label: labelOf(key) }))
    ]
  },
  async roll({ testId, tokenId, difficulty }) {
    const cast = await Loom.api.get(`/cast/${tokenId}`)
    const actor = Loom.actors.get(cast?.actorId)
    if (!actor) return false
    const [kind, key] = testId.split(':')

    if (kind === 'passive') {
      const dice = await WOD5E.api.getBasicDice({ valuePaths: poolPaths(actor, POOLS[key]), actor })
      const total = Math.floor(dice / 2)
      return { passed: total >= difficulty, total }
    }

    let roll
    if (kind === 'pool') roll = await rollPool(actor, POOLS[key])
    else if (actor.type === 'spc') roll = await rollPool(actor, [key])
    else roll = await WOD5E.api.RollFromDataset({ dataset: { selectDialog: true, skill: key }, actor })

    // The successes were already counted here (criticals included), so the server does not have to roll again
    return isRoll(roll) ? { passed: roll.total >= difficulty, total: roll.total } : false
  }
}

/** Opens a lock with a WoD pool. The Loom reads the total of a server roll, so the successes go out as a plain number. */
export async function rollLootCheck(actorId, checkId, tag) {
  const actor = Loom.actors.get(actorId)
  const keys = LOOT_POOLS[checkId]
  if (!actor || !keys) return false
  const label = t(`WOD5E.Tiles.Loot.${checkId}`)
  const roll = await rollPool(actor, keys, label)
  if (!isRoll(roll)) return false
  Loom.dispatchRoll({ formula: String(roll.total), actorId, mode: 'selfroll', meta: { label, lootCheck: tag } })
  return true
}

const TRACK = /^(health|willpower|crinosHealth)(?:\.(value|superficial|aggravated))?$/

/** Writes a new state of a damage track: on the token when it is unlinked (no actorId), else on the actor. */
export async function changeTrack({ castId, actorId }, name, change) {
  const path = actorId ? `/actors/${actorId}` : `/cast/${castId}`
  const doc = await Loom.api.get(path)
  const track = doc?.systemData?.[name]
  if (!track?.max) throw new Error(`no ${name} track on ${path}`)
  const type = doc.type ?? Loom.actors.get(doc.actorId)?.type
  const old = { max: Number(track.max), superficial: Number(track.superficial) || 0, aggravated: Number(track.aggravated) || 0 }
  const next = change(old, type)
  await Loom.api.put(path, { systemData: { [name]: { ...next, value: trackValue({ ...old, ...next }) } } })
  return { name: doc.name, old, next }
}

/** Damage from a weapon or a trap. Vampires halve (round up) superficial health damage. */
export const damageHealth = (target, dmg, agg) =>
  changeTrack(target, 'health', (track, type) => applyDamage(track, dmg, agg, type === 'vampire'))

export function onTileAttribute(change) {
  const [, name, field] = TRACK.exec(change.attribute) ?? []
  if (!name) return
  changeTrack(change, name, (track, type) => applyTileChange(track, { ...change, field, halve: name === 'health' && type === 'vampire' }))
    .then(({ name: who, old, next }) => {
      if (old.superficial === next.superficial && old.aggravated === next.aggravated) return
      return Loom.chat.post({
        flags: {
          wod5e: {
            name: Loom.utils.escapeHTML(who ?? ''),
            description: t('WOD5E.Tiles.TrackChanged', { track: t(`WOD5E.Tiles.Track.${name}`), superficial: next.superficial, aggravated: next.aggravated, max: old.max })
          }
        }
      })
    })
    .catch((err) => {
      console.error('World of Darkness 5e | Tile damage failed:', err)
      Loom.ui?.notifications.warn(t('WOD5E.Tiles.DamageFailed'))
    })
  return false // the engine would lower `value`, which the sheet derives from the damage boxes
}

export function initTiles() {
  Loom.LoomHooks.on('preTileAttribute', onTileAttribute)
  Loom.loot?.registerRoller?.(rollLootCheck)
}
