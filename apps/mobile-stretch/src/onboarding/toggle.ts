/** Adds what isn't there and removes what is, keeping the order of the taps. */
export const toggle = <Item>(items: Item[], item: Item): Item[] =>
  items.includes(item)
    ? items.filter((other) => other !== item)
    : [...items, item];
