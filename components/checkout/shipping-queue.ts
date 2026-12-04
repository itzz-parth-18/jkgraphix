export function createShippingQueue() {
  let version = 0;
  let tail: Promise<void> = Promise.resolve();

  function invalidate() {
    version += 1;
  }

  function enqueue<T>(operation: () => Promise<T>, onSuccess: (value: T) => void, onError: (error: unknown) => void) {
    const current = ++version;
    tail = tail.then(async () => {
      if (current !== version) return;
      try {
        const value = await operation();
        if (current === version) onSuccess(value);
      } catch (error) {
        if (current === version) onError(error);
        else console.error("Superseded shipping update failed:", error);
      }
    });
    return () => { if (current === version) invalidate(); };
  }

  return { enqueue, invalidate };
}
