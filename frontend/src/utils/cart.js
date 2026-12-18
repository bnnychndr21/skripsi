export function readCart() {
  try {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    return Array.isArray(cart) ? cart : [];
  } catch {
    return [];
  }
}

export function saveCart(cart) {
  localStorage.setItem('cart', JSON.stringify(cart));
}

export function reconcileCartWithProducts(cart, products) {
  if (!Array.isArray(cart) || !Array.isArray(products)) {
    return { cart: Array.isArray(cart) ? cart : [], changed: false, removedCount: 0 };
  }

  const byId = new Map();
  const byName = new Map();

  for (const product of products) {
    if (!product || product.id === undefined || product.id === null) continue;
    byId.set(Number(product.id), product);
    if (typeof product.name === 'string' && product.name.trim()) {
      byName.set(product.name.trim().toLowerCase(), product);
    }
  }

  const mergedById = new Map();
  let removedCount = 0;
  let changed = false;

  for (const item of cart) {
    if (!item) {
      removedCount += 1;
      changed = true;
      continue;
    }

    const numericId = Number(item.id);
    const normalizedName = typeof item.name === 'string' ? item.name.trim().toLowerCase() : '';
    const liveProduct = byId.get(numericId) || (normalizedName ? byName.get(normalizedName) : undefined);

    if (!liveProduct) {
      removedCount += 1;
      changed = true;
      continue;
    }

    const liveId = Number(liveProduct.id);
    const qty = Math.min(99, Math.max(1, Number(item.quantity) || 1));

    if (
      liveId !== numericId
      || Number(liveProduct.price) !== Number(item.price)
      || liveProduct.name !== item.name
      || qty !== item.quantity
    ) {
      changed = true;
    }

    if (mergedById.has(liveId)) {
      const existing = mergedById.get(liveId);
      existing.quantity = Math.min(99, existing.quantity + qty);
      changed = true;
    } else {
      mergedById.set(liveId, {
        id: liveProduct.id,
        name: liveProduct.name,
        price: liveProduct.price,
        image: liveProduct.image,
        category_id: liveProduct.category_id,
        quantity: qty,
      });
    }
  }

  const synced = Array.from(mergedById.values());
  if (synced.length !== cart.length) {
    changed = true;
  }

  return { cart: synced, changed, removedCount };
}
