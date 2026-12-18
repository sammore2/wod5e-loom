export const preparePatronSpiritContext = async function (context, item) {
  const itemData = item.system
  const patronSpirit = itemData.patronSpirit

  // Tab data
  context.tab = context.tabs.patronSpirit

  // Part-specific data
  context.patronSpirit = patronSpirit
  context.enrichedPatronSpiritDescription =
    await Loom.text.enrich(
      patronSpirit?.description || ''
    )
  context.enrichedFavor = await Loom.text.enrich(
    patronSpirit?.favor || ''
  )
  context.enrichedBan = await Loom.text.enrich(
    patronSpirit?.ban || ''
  )

  return context
}

export const prepareGuidingSpiritDetailsContext = async function (context, item) {
  const itemData = item.system

  // Tab data
  context.tab = context.tabs.details

  context.favor = itemData?.favor || ''
  context.ban = itemData?.ban || ''

  // Part-specific data
  context.enrichedFavor = await Loom.text.enrich(
    itemData?.favor || ''
  )
  context.enrichedBan = await Loom.text.enrich(
    itemData?.ban || ''
  )

  return context
}
