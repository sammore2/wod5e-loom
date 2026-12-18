const BaseItemClass = globalThis.Item || globalThis.window?.CONFIG?.Item?.documentClass || globalThis.Loom?.LoomItem || class {}

/**
 * Extend the base Item document and put all our base functionality here
 * @extends {BaseItemClass}
 */
export class WoDItem extends BaseItemClass {
  // Sem isto, `this.constructor.name` ("WoDItem") vira o `documentName` usado pra montar a
  // rota da API e o nome do campo de sistema em `ClientDocument.update()` — quebra tanto o
  // endpoint (`/woditems` em vez de `/items`) quanto a expansão de `system.*` pra `data`.
  static documentName = 'Item'

  prepareData() {
    super.prepareData()
  }

  // Stage methods must exist on this class itself: when Loom borrows this
  // prototype onto a raw API row, `this.<stage>()` resolves through the row's
  // own prototype chain and would otherwise throw.
  prepareBaseData() {
    super.prepareBaseData()
  }

  prepareEmbeddedDocuments() {
    super.prepareEmbeddedDocuments()
  }

  async prepareDerivedData() {}
}

export function getDefaultItemImg(type) {
  const itemsList = globalThis.WOD5E?.ItemTypes?.getList?.({}) ?? {}
  const raw = itemsList[type]?.img || 'marketplace/rulesets/wod5e/assets/icons/items/item-default.svg'
  if (/^(https?:\/\/|\/|data:)/.test(raw)) return raw
  return `/${raw}`
}

// Handle setting default item data
globalThis.Loom?.LoomHooks?.on('preCreateItem', (document, data) => {
  const alterations = {}
  const currentImg = data.imgUrl || data.img

  // Get default item image based on the item type
  if (!currentImg || currentImg === 'icons/svg/item-bag.svg') {
    const itemImg = getDefaultItemImg(data.type)
    alterations.img = itemImg
    alterations.imgUrl = itemImg
  }

  // Update the source document
  if (Object.keys(alterations).length > 0 && typeof document?.updateSource === 'function') {
    document.updateSource(alterations)
  }
})

// Loom sidebar item creation emits `item.created` with empty `imgUrl` instead of `preCreateItem`.
globalThis.Loom?.LoomHooks?.on('item.created', (data) => {
  const item = Loom.items?.get?.(data?.id)
  if (!item) return
  if (item.imgUrl && item.imgUrl !== 'icons/svg/item-bag.svg') return
  const canEdit = Loom.user?.isGM || item.testUserPermission?.(Loom.user, CONST?.DOCUMENT_OWNERSHIP_LEVELS?.OWNER)
  if (!canEdit) return
  item.update({ imgUrl: getDefaultItemImg(item.type) }).catch(() => {})
})
