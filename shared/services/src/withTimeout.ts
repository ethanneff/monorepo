/** Rejects when an action takes too long. The action itself keeps running. */
export const withTimeout = async <T>(
  action: Promise<T>,
  milliseconds: number,
  name: string,
): Promise<T> => {
  const timers: ReturnType<typeof setTimeout>[] = [];
  const timeout = new Promise<never>((_resolve, reject) => {
    timers.push(
      setTimeout(() => {
        reject(new Error(`${name} timed out`));
      }, milliseconds),
    );
  });
  try {
    return await Promise.race([action, timeout]);
  } finally {
    for (const timer of timers) clearTimeout(timer);
  }
};
