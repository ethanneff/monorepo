export const NAME_LENGTH = 60;
export const WHY_LENGTH = 300;

/**
What someone typed, as it can be kept: without half an emoji, which some keyboards
leave behind, and without letters that have no code. The database refuses those, and
one refused row would stop every backup. Nothing when it is empty.
*/
export const clean = (text = '', length = NAME_LENGTH): string | undefined => {
  const letters = Array.from(text, (letter) => {
    const code = letter.codePointAt(0) ?? 0;

    return code === 0 || (code >= 0xd8_00 && code <= 0xdf_ff) ? '' : letter;
  });
  const short = letters.slice(0, length).join('').trim();

  return short === '' ? undefined : short;
};
