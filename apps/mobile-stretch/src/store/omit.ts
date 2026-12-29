/** A copy without some of its fields. */
export const omit = <Item extends object, Key extends keyof Item>(
  item: Item,
  ...keys: Key[]
): Omit<Item, Key> =>
  Object.fromEntries(
    Object.entries(item).filter(([key]) => !keys.includes(key as Key)),
  ) as Omit<Item, Key>;
