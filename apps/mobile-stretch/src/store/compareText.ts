/** Puts texts in the order the database has for them with `collate "C"`. */
export const compareText = (a: string, b: string): number => {
  const [left, right] = [a, b].map((text) =>
    Array.from(text, (letter) => letter.codePointAt(0) ?? 0),
  );
  const place = left.findIndex((code, index) => code !== right.at(index));

  // `at` gives nothing past the end, so a longer text is the later one.
  return place === -1
    ? left.length - right.length
    : left[place] - (right.at(place) ?? -1);
};
