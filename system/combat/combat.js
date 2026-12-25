// WoD5e combat on the VTT's own combat tab. The GM's "Start combat" fires `combatInitiative`; we hold it
// open while everyone presses "Declarar" (first press = highest initiative, no roll), then hand the totals to
// the host (ctx.initiatives, clamped -20..100). Actions (attack / defense / one roll / flee) live in a small panel.
// Rules and state machine: combat-logic.js. Declaration rows are keyed by castId (or actorId in Theatre mode, as the host keys ctx.initiatives).
import { reduce, newState } from './combat-logic.js'
import { damageHealth } from '../scripts/loom-tiles.js'
import { WOD5eDice } from '../scripts/system-rolls.js'

const SOCK = 'system.wod5e'
const isGM = () => (Loom.user?.role ?? 0) >= 4
const emit = (d) => Loom.socket.emit(SOCK, d)
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
let lastRoll = null
let state = null // GM holds the truth, everyone renders the broadcast copy
let decl = null // GM: declaration in progress { rows, order, update(), finish() }

const ownsActor = (id) => {
  const a = Loom.actors.get(id)
  return !!a?.testUserPermission?.(Loom.user, CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER)
}

/** Small fixed box with a title, body html and click handling via data-act. */
function box(id, onAct, extra = '') {
  document.getElementById(id)?.remove()
  const el = document.createElement('div')
  el.id = id
  el.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:10000;background:#1b1b1f;color:#eee;border:1px solid #8a1c1c;padding:10px;max-width:300px;font-size:13px;' + extra
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b) onAct(b.dataset, el) })
  document.body.append(el)
  return el
}

// ---- declaration phase ---------------------------------------------------------------------------------
function declareBox(rows) {
  // rows: [{key, name}] the player may press for (GM: all)
  const el = box('wod-declare', (d) => {
    if (isGM()) decl?.add(d.key)
    else emit({ action: 'wodDeclare', key: d.key })
    el.querySelector(`[data-key="${CSS.escape(d.key)}"]`)?.setAttribute('disabled', '')
  })
  el.innerHTML = `<b>Declarar ação!</b> (quem declara primeiro age primeiro)<br>` +
    rows.map((r) => `<button data-act data-key="${esc(r.key)}">${esc(r.name)}</button>`).join(' ') +
    (isGM() ? '<hr><button data-act data-key="__end">Encerrar declaração</button>' : '')
  return el
}

async function collect(ctx) {
  // row.key is what the host reads in ctx.initiatives: castId for tokens, actorId in Theatre mode.
  const rows = []
  for (const key of ctx.castIds ?? []) {
    try {
      const c = await Loom.api.get(`/cast/${key}`)
      rows.push({ key, actorId: c?.actorId, name: c?.name || key })
    } catch { /* token without data keeps the host default */ }
  }
  for (const key of ctx.actorIds ?? []) {
    const a = Loom.actors.get(key)
    if (a) rows.push({ key, actorId: key, name: a.name })
  }
  if (!rows.length) return
  return new Promise((resolve) => {
    const order = []
    const el = declareBox(rows)
    const finish = () => {
      el.remove()
      decl = null
      rows.forEach((r) => {
        const i = order.indexOf(r.key)
        // declared: 100, 99, ...; undeclared share the rest, below everyone who declared
        ctx.initiatives[r.key] = i >= 0 ? 100 - i : 0
      })
      state = newState()
      order.forEach((k) => { const r = rows.find((x) => x.key === k); state = reduce(state, 'declare', { id: k, name: r.name, actorId: r.actorId }) })
      broadcast()
      resolve()
    }
    decl = {
      add: (k) => {
        if (k === '__end') return finish()
        if (rows.some((r) => r.key === k) && !order.includes(k)) order.push(k)
        if (order.length === rows.length) finish()
      }
    }
    emit({ action: 'wodOpen', rows })
  })
}

// ---- weapons, armor, damage ----------------------------------------------------------------------------
const sd = (o) => o?.systemData ?? o?.system ?? o?.data ?? {} // actors: systemData, items: data
const loadActor = (id) => Loom.api.get(`/actors/${id}?populate=true`)

/** Weapons the actor carries and its best armor value (the item model has no "equipped" flag). */
async function gear(actorId) {
  const items = (await loadActor(actorId))?.items ?? []
  const num = (i, k) => Number(sd(i)[k]) || 0
  return {
    weapons: items.filter((i) => i.type === 'weapon').map((i) => ({ name: i.name, dmg: num(i, 'weaponvalue'), agg: !!sd(i).aggravated })),
    arm: Math.max(0, ...items.filter((i) => i.type === 'armor').map((i) => num(i, 'armorvalue')))
  }
}

/** Asks which weapon is used and whether the damage is aggravated. Resolves null when cancelled. */
function pickWeapon(weapons) {
  return new Promise((resolve) => {
    const el = box('wod-pick', (d) => {
      const agg = el.querySelector('input').checked || (d.i !== 'x' && d.i !== '-' && weapons[d.i].agg)
      el.remove()
      resolve(d.i === 'x' ? null : { dmg: d.i === '-' ? 0 : weapons[d.i].dmg, agg })
    }, 'left:330px;')
    el.innerHTML = '<b>Arma</b> <button data-act data-i="x">×</button><br><label><input type="checkbox"> Dano agravado</label><br>' +
      weapons.map((w, i) => `<button data-act data-i="${i}">${esc(w.name)} (+${w.dmg}${w.agg ? ', agravado' : ''})</button>`).join('') +
      '<button data-act data-i="-">Desarmado (+0)</button>'
  })
}

/** Writes the damage on the victim's health track (token data for an unlinked token, actor otherwise). */
async function applyDamage({ victim, dmg, agg }) {
  if (!dmg) return
  try {
    // no cast in Theatre mode; a linked token keeps its health on the actor
    const cast = await Loom.api.get(`/cast/${victim.id}`).catch(() => null)
    await damageHealth({ castId: victim.id, actorId: cast?.isLinked === false ? '' : victim.actorId }, dmg, agg)
  } catch (e) {
    Loom.ui?.notifications.warn(`Não consegui aplicar o dano em ${victim.name}.`)
  }
}

// ---- action panel --------------------------------------------------------------------------------------
const btn = (act, kind, label) => `<button data-act data-op="${act}" data-kind="${kind}">${label}</button>`

function renderPanel() {
  if (!state) return
  const el = box('wod-combat', async (d) => {
    if (d.op === 'close') return el.remove()
    if (d.op === 'unmod' && isGM()) return gmOp('unmod', { id: d.t, i: Number(d.i) })
    if (d.op === 'mod' && isGM()) return modBox()
    if (d.op === 'confirm' && d.kind === 'force' && isGM()) return gmOp('confirm', { force: true })
    const who = Loom.chat.author()
    const actor = Loom.actors.get(who.actor)
    if (!actor) return Loom.ui?.notifications.warn('Selecione um token/personagem.')
    // same key as the declaration: the token (castId) when it is in the order, else the actor (Theatre mode)
    const id = state.order.some((o) => o.id === who.token) ? who.token : actor.id
    const p = { id, name: who.alias || actor.name, actorId: actor.id, kind: d.kind }
    if (d.op === 'attack' || d.op === 'respond') {
      const dataset = { selectDialog: true }
      if (d.kind === 'social') {
        // Storyteller modifiers become extra (or fewer) dice through the roll's flatMod
        p.mod = (state.mods[id] || []).reduce((t, m) => t + m.n, 0)
        dataset.flatMod = p.mod
        dataset.label = 'Confronto social'
      } else {
        // damage pool: weapon value + armor are read here, the successes decide the margin
        const g = await gear(actor.id)
        p.arm = g.arm
        if (d.kind !== 'defense') {
          const w = await pickWeapon(g.weapons)
          if (!w) return
          Object.assign(p, w)
        }
      }
      lastRoll = null // the player picks the pool in the normal roll dialog
      await WOD5E.api.RollFromDataset({ dataset }, actor)
      if (lastRoll?.total == null) return
      p.succ = lastRoll.total
      p.msgId = Loom.messages?.contents?.at(-1)?.id || null
    }
    if (isGM()) gmOp(d.op, p)
    else emit({ action: 'wodOp', op: d.op, payload: p })
  })
  const s = state
  const pk = s.pending?.kind
  const pend = s.clash
    ? `<b>${esc(s.clash.a.name)}</b> (${s.clash.a.succ})${s.clash.aOk ? ' ✓' : ''} × <b>${esc(s.clash.b.name)}</b> (${s.clash.b.succ})${s.clash.bOk ? ' ✓' : ''}<br>` +
      `<small>Rerole Força de Vontade no chat se quiser, depois confirme:</small><br>` +
      btn('confirm', '', 'Confirmar') + (isGM() ? btn('confirm', 'force', 'Resolver (GM)') : '')
    : s.pending
      ? `<b>${esc(s.pending.name)}</b> ${pk === 'oneroll' ? 'rolagem única' : pk === 'social' ? 'confronto social' : 'ataca'}: ${s.pending.succ}<br>` +
        (pk === 'social' ? btn('respond', 'social', 'Responder') : btn('respond', 'defense', 'Defender') + btn('respond', 'attack', 'Contra-atacar'))
      : btn('attack', 'attack', 'Atacar') + btn('attack', 'oneroll', 'Rolagem única') + btn('attack', 'social', 'Confronto social')
  const mods = (o) => (s.mods[o.id] || []).map((m, i) =>
    ` <small>${m.n > 0 ? '+' : ''}${m.n} ${esc(m.label)}${isGM() ? ` <button data-act data-op="unmod" data-t="${esc(o.id)}" data-i="${i}">×</button>` : ''}</small>`).join('')
  el.innerHTML = `<b>Combate WoD</b> <button data-act data-op="close">×</button><ol>` +
    s.order.map((o) => `<li>${esc(o.name)}${mods(o)}</li>`).join('') + `</ol>${pend} ${btn('flee', '', 'Fugir')}` +
    (isGM() ? ` ${btn('mod', '', 'Modificador (social)')}` : '') +
    `<ul>${s.log.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` +
    (s.fled.length ? `<small>Fugiram: ${s.fled.map((f) => esc(f.name)).join(', ')}</small>` : '')
}

/** GM form: temporary dice modifier on one combatant's social rolls (coterie, compulsion, low Humanity...). */
function modBox() {
  const el = box('wod-mod', (d) => {
    if (d.close) return el.remove()
    const n = parseInt(el.querySelector('[name=n]').value, 10)
    const label = el.querySelector('[name=label]').value.trim()
    if (!n || !label) return
    gmOp('mod', { id: el.querySelector('select').value, label, n })
  }, 'left:330px;')
  el.innerHTML = '<b>Modificador social</b> <button data-act data-close="1">×</button><br>' +
    `<select>${state.order.map((o) => `<option value="${esc(o.id)}">${esc(o.name)}</option>`).join('')}</select><br>` +
    '<input name="label" list="wod-mod-presets" placeholder="Motivo"><datalist id="wod-mod-presets">' +
    ['Coterie', 'Compulsão', 'Humanidade baixa', 'Circunstância'].map((x) => `<option value="${x}">`).join('') +
    '</datalist><br><input name="n" type="number" placeholder="+2 / -2" style="width:80px"> <button data-act>Adicionar</button>'
}

function broadcast() {
  emit({ action: 'wodState', state })
  renderPanel()
}

function gmOp(op, p) {
  if (!state) return
  state = reduce(state, op, p)
  // fleeing also leaves the host's combat; only the GM client may do it
  if (op === 'flee') Loom.combats.removeCombatant(Loom.world.id, p.id).catch(() => Loom.ui?.notifications.warn('Não consegui tirar do combate do Loom.'))
  // the last log line is the combat record in chat
  const line = state.log.at(-1)
  if (line) Loom.chat.post({ flags: { wod5e: { name: 'Combate', description: esc(line) } } })
  if (state.last) applyDamage(state.last)
  broadcast()
}

export function initCombat() {
  // Capture the roll the system makes so the panel can compare successes.
  const orig = WOD5eDice.Roll
  WOD5eDice.Roll = async function (...a) { return (lastRoll = await orig.apply(this, a)) }

  Loom.LoomHooks.on('combatInitiative', (ctx) => {
    try { ctx.pending.push(collect(ctx).catch(() => {})) } catch { /* host falls back to its d20 */ }
  })

  Loom.LoomHooks.on('wod5e.willpowerReroll', ({ messageId, actorId, total }) => {
    const c = state?.clash
    if (!c) return
    const side = [c.a, c.b].find((x) => (x.msgId ? x.msgId === messageId : x.actorId === actorId))
    if (!side) return
    const payload = { id: side.id, succ: total }
    if (isGM()) gmOp('reroll', payload)
    else emit({ action: 'wodOp', op: 'reroll', payload })
  })

  Loom.socket.on(SOCK, (d) => {
    if (!d?.action) return
    if (isGM()) {
      if (d.action === 'wodDeclare') decl?.add(d.key)
      if (d.action === 'wodOp') gmOp(d.op, d.payload)
      return
    }
    if (d.action === 'wodOpen') {
      const mine = d.rows.filter((r) => ownsActor(r.actorId))
      if (mine.length) declareBox(mine)
    }
    if (d.action === 'wodState') { state = d.state; document.getElementById('wod-declare')?.remove(); renderPanel() }
  })
}
