const fields = Loom.fields

export function dicepoolFields() {
  return {
    dicepool: new fields.ObjectField({ initial: {} })
  }
}
