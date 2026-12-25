import { _rollItem } from '../actor/scripts/item-roll.js'

// Exposed as WOD5E.api._onRollItemFromMacro in main.js.
export function _onRollItemFromMacro(itemName) {
  const speaker = Loom.chat.author()
  let actor
  if (speaker.token) actor = Loom.actors.tokens[speaker.token]
  if (!actor) actor = Loom.actors.get(speaker.actor)
  const item = actor ? actor.items.find((i) => i.name === itemName) : null
  if (!item)
    return Loom.ui?.notifications.warn(`Your controlled Actor does not have an item named ${itemName}`)

  _rollItem(actor, item)
}
