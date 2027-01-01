const PRIME = 16_777_619;

/** A number that changes when any part of the text does. */
export const getSum = (text: string): number => {
  let sum = 0;

  for (let index = 0; index < text.length; index += 1) {
    sum = Math.imul(sum, PRIME) + (text.codePointAt(index) ?? 0) + 1;
  }

  return Math.abs(sum);
};
