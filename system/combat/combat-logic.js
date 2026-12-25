// Pure combat state machine (no Loom globals) so it can be tested with plain node.
// Initiative = order of declaration; no initiative roll.
// Combatant payload p: { id, name, actorId, kind, succ, dmg (weapon value), arm (armor value), agg (aggravated) }

export const newState = () => ({ round: 1, order: [], turn: 0, fled: [], pending: null, clash: null, log: [], last: null, mods: {} })

const win = (a, b) => (a > b ? 1 : a < b ? -1 : 0)

/** Applies one op to a state, returns the new state. ops: declare, attack, respond, reroll, confirm, flee, next */
export function reduce(state, op, p = {}) {
  const s = structuredClone(state)
  const say = (t) => { s.log = [...s.log, t].slice(-8) }
  s.last = null // set only when this op dealt damage: { victim, dmg, agg }
  // Damage = net successes + winner's weapon value - loser's armor value (min 0). Rule assumption: change it here.
  const hit = (w, l, margin) => {
    const dmg = Math.max(0, margin + (w.dmg || 0) - (l.arm || 0))
    s.last = { victim: { id: l.id, actorId: l.actorId, name: l.name }, dmg, agg: !!w.agg }
    return `${l.name} sofre ${dmg} de dano ${w.agg ? 'agravado' : 'superficial'}`
  }
  const idx = s.order.findIndex((o) => o.id === p.id)

  if (op === 'declare' && idx < 0 && !s.fled.some((o) => o.id === p.id)) {
    s.order.push({ id: p.id, name: p.name, actorId: p.actorId })
    say(`${p.name} declara (#${s.order.length})`)
  } else if (op === 'attack' && idx >= 0 && !s.pending && !s.clash) {
    // kind: 'attack' | 'oneroll' | 'social'
    s.pending = { ...p }
    say(`${p.name} ${p.kind === 'oneroll' ? 'inicia ROLAGEM ÚNICA' : p.kind === 'social' ? 'inicia CONFRONTO SOCIAL' : 'ataca'} (${p.succ} sucessos${p.mod ? `, mod ${p.mod > 0 ? '+' : ''}${p.mod}` : ''})`)
  } else if (op === 'respond' && s.pending && idx >= 0 && p.id !== s.pending.id) {
    // Move to 1v1 clash so both sides can spend Willpower reroll before damage/result is finalized.
    s.clash = { a: s.pending, b: p, aOk: false, bOk: false }
    s.pending = null
    say(`${s.clash.a.name} (${s.clash.a.succ}) x ${p.name} (${p.succ}) — aguardando Força de Vontade / confirmação`)
  } else if (op === 'reroll' && s.clash) {
    const side = s.clash.a.id === p.id ? s.clash.a : s.clash.b.id === p.id ? s.clash.b : null
    if (side) {
      side.succ = p.succ
      say(`${side.name} rerrolou Força de Vontade: ${p.succ} sucessos`)
    }
  } else if (op === 'confirm' && s.clash) {
    if (p.force) { s.clash.aOk = true; s.clash.bOk = true }
    else if (p.id === s.clash.a.id) s.clash.aOk = true
    else if (p.id === s.clash.b.id) s.clash.bOk = true
    if (s.clash.aOk && s.clash.bOk) {
      const { a, b } = s.clash
      const r = win(a.succ, b.succ)
      const m = Math.abs(a.succ - b.succ)
      const score = `(${a.succ} x ${b.succ})`
      const winnerHit = () => (r > 0 ? hit(a, b, m) : hit(b, a, m))
      if (a.kind === 'social') {
        // no weapon, armor or health: only who wins and by how much
        say(r === 0 ? `Confronto social empatado ${score}` : `Confronto social: ${r > 0 ? a.name : b.name} vence por ${m} ${score}`)
      } else if (a.kind === 'oneroll') {
        say(r === 0 ? `Rolagem única empatada ${score}` : `Rolagem única: ${r > 0 ? a.name : b.name} vence ${score}; ${winnerHit()}`)
      } else if (b.kind === 'defense') {
        say(r > 0 ? `${a.name} acerta ${score}: ${hit(a, b, m)}` : `${b.name} defende ${score}`)
      } else {
        say(r === 0 ? `Ataques se anulam ${score}` : `${r > 0 ? a.name : b.name} vence o choque ${score}: ${winnerHit()}`)
      }
      s.clash = null
    }
  } else if (op === 'mod' && idx >= 0) {
    // Storyteller modifier on dice of a social roll (coterie members, circumstances...). n may be negative.
    s.mods[p.id] = [...(s.mods[p.id] || []), { label: p.label, n: p.n }]
    say(`Mestre: ${p.n > 0 ? '+' : ''}${p.n} dados sociais para ${s.order[idx].name} (${p.label})`)
  } else if (op === 'unmod' && idx >= 0) {
    // one modifier (p.i) or all of them
    const left = Number.isInteger(p.i) ? (s.mods[p.id] || []).filter((_, k) => k !== p.i) : []
    if (left.length) s.mods[p.id] = left
    else delete s.mods[p.id]
    say(`Mestre: modificador removido de ${s.order[idx].name}`)
  } else if (op === 'flee' && idx >= 0) {
    s.fled.push(s.order[idx])
    s.order.splice(idx, 1)
    if (s.pending?.id === p.id) s.pending = null
    if (s.clash && (s.clash.a.id === p.id || s.clash.b.id === p.id)) s.clash = null
    if (idx < s.turn) s.turn--
    if (s.turn >= s.order.length) s.turn = 0
    say(`${p.name} FOGE do combate`)
  } else if (op === 'next' && s.order.length) {
    s.turn = (s.turn + 1) % s.order.length
    if (s.turn === 0) { s.round++; say(`Rodada ${s.round}`) }
  }
  return s
}

/** New health track after damage. Superficial overflowing the track becomes aggravated. Pure. */
export function applyHealth(h, dmg, agg) {
  const max = h.max
  let { superficial: sup, aggravated: ag } = h
  if (agg) ag = Math.min(max, ag + dmg)
  else {
    sup += dmg
    if (sup + ag > max) { ag = Math.min(max, ag + sup + ag - max); sup = max - ag } // aggravated overwrites superficial boxes
  }
  return { superficial: Math.max(0, sup), aggravated: ag }
}

/** Damage as it reaches the track: `halve` halves (round up) superficial damage. Pure. */
export const applyDamage = (track, dmg, agg, halve) => applyHealth(track, !agg && halve ? Math.ceil(dmg / 2) : dmg, agg)

/** What is left of a track: superficial damage counts half. 0 only when it is full of aggravated damage. Pure. */
export const trackValue = ({ max, superficial, aggravated }) => max - aggravated - superficial / 2

/**
 * A tile's change ("- 3", "+ 2", "= 0") on a damage track. On the track itself, minus is superficial damage, plus heals
 * superficial only and "= N" leaves N clean boxes, the rest aggravated. On `superficial`/`aggravated` it edits those boxes. Pure.
 */
export function applyTileChange(track, { field, delta, setTo, halve }) {
  const { max, superficial, aggravated } = track
  const clamp = (n, top) => Math.min(top, Math.max(0, Math.round(n)))
  if (field === 'aggravated' || field === 'superficial') {
    const amount = setTo ?? track[field] + delta
    if (setTo === null && delta > 0) return applyHealth(track, Math.round(delta), field === 'aggravated')
    if (field === 'superficial') return { superficial: clamp(amount, max - aggravated), aggravated }
    const ag = clamp(amount, max)
    return { superficial: Math.min(superficial, max - ag), aggravated: ag }
  }
  if (setTo !== null) return { superficial: 0, aggravated: clamp(max - setTo, max) }
  if (delta < 0) return applyDamage(track, Math.round(-delta), false, halve)
  return { superficial: clamp(superficial - delta, max), aggravated }
}
