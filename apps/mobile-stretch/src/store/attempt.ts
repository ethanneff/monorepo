type Attempt<Value> = { hasFailed: false; value: Value } | { hasFailed: true };

// The error itself is dropped, because its message can quote what a person
// wrote or name their photo.
export const attempt = <Value>(work: () => Value): Attempt<Value> => {
  try {
    return { hasFailed: false, value: work() };
  } catch {
    return { hasFailed: true };
  }
};
