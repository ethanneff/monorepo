/** Reads `## Category` headings and `| ID | ...` rows, so the rubric has one source. */
export const parseRubric = (markdown) => {
  const categories = [];
  for (const line of markdown.split('\n')) {
    const heading = /^## (.+)$/.exec(line);
    if (heading) categories.push({ checks: [], name: heading[1].trim() });
    const row = /^\|\s*([A-Z]{1,2}\d+)\s*\|/.exec(line);
    if (row) categories.at(-1)?.checks.push(row[1]);
  }
  return categories.filter(({ checks }) => checks.length > 0);
};

export const categoryOf = (rubric, check) =>
  rubric.find(({ checks }) => checks.includes(check))?.name;
