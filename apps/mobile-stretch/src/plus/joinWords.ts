/** "creative", "creative or social", or "creative, mindful, or social". */
export const joinWords = (words: string[], last: 'and' | 'or'): string => {
  return words.length < 3
    ? words.join(` ${last} `)
    : `${words.slice(0, -1).join(', ')}, ${last} ${words.at(-1)}`;
};
