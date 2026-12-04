type PendingQuantityUpdate = {
  quantity: number;
};

export function enqueueLatestQuantityUpdate(
  pendingUpdates: Map<string, PendingQuantityUpdate>,
  itemId: string,
  quantity: number,
  persist: (quantity: number) => Promise<void>,
  reconcile: (error: unknown) => Promise<void>,
  onSettled: () => void
) {
  const pendingUpdate = pendingUpdates.get(itemId);
  if (pendingUpdate) {
    pendingUpdate.quantity = quantity;
    return;
  }

  const update = { quantity };
  pendingUpdates.set(itemId, update);

  void (async () => {
    let persistedQuantity: number | null = null;

    try {
      while (persistedQuantity !== update.quantity) {
        const quantityToPersist: number = update.quantity;
        await persist(quantityToPersist);
        persistedQuantity = quantityToPersist;
      }
    } catch (error) {
      if (pendingUpdates.get(itemId) === update) {
        pendingUpdates.delete(itemId);
      }

      try {
        await reconcile(error);
      } catch (reconcileError) {
        console.error("Failed to reconcile cart quantity.", reconcileError);
      }
    } finally {
      if (pendingUpdates.get(itemId) === update) {
        pendingUpdates.delete(itemId);
      }
      if (!pendingUpdates.has(itemId)) onSettled();
    }
  })();
}
