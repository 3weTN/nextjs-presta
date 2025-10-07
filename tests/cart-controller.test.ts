import test from "node:test";
import assert from "node:assert/strict";
import { createCartController, getCartController, setCartController } from "../src/container/cart";
import type { CartRepository } from "../src/domain/cart/cart-repository";
import type { CartSession } from "../src/domain/cart/cart-session";
import type { Cart } from "../src/lib/types";

class StubCartSession implements CartSession {
  constructor(private cartId: number | null = null) {}

  async getCartId(): Promise<number | null> {
    return this.cartId;
  }

  async setCartId(cartId: number): Promise<void> {
    this.cartId = cartId;
  }

  async clear(): Promise<void> {
    this.cartId = null;
  }
}

class StubCartRepository implements CartRepository {
  constructor(private cart: Cart | null) {}

  fetchById(): Promise<Cart | null> {
    return Promise.resolve(this.cart);
  }

  createCart(): Promise<number> {
    return Promise.resolve(this.cart?.id ?? 0);
  }

  addItem(): Promise<Cart> {
    if (!this.cart) {
      throw new Error("No cart");
    }
    return Promise.resolve(this.cart);
  }

  setItemQuantity(): Promise<Cart> {
    if (!this.cart) {
      throw new Error("No cart");
    }
    return Promise.resolve(this.cart);
  }

  removeItem(): Promise<Cart> {
    if (!this.cart) {
      throw new Error("No cart");
    }
    return Promise.resolve(this.cart);
  }

  ensureCart(): Promise<number> {
    return Promise.resolve(this.cart?.id ?? 0);
  }
}

function makeCart(): Cart {
  return {
    id: 42,
    currencyId: 1,
    items: [],
    totalProductsWithTax: 0,
    totalProductsWithoutTax: 0,
    totalShippingWithTax: 0,
    totalShippingWithoutTax: 0,
    totalPaidWithTax: 0,
    totalPaidWithoutTax: 0,
  };
}

test("Cart container override returns persisted cart when available", async () => {
  const cart = makeCart();
  const controller = createCartController(
    new StubCartRepository(cart),
    new StubCartSession(cart.id)
  );
  setCartController(controller);
  try {
    const result = await getCartController().fetchCurrent();
    assert.equal(result?.id, cart.id);
  } finally {
    setCartController(null);
  }
});

test("CartController.fetchCurrent clears session when cart missing", async () => {
  const session = new StubCartSession(5);
  const controller = createCartController(
    new StubCartRepository(null),
    session
  );
  setCartController(controller);
  try {
    const result = await getCartController().fetchCurrent();
    assert.equal(result, null);
    assert.equal(await session.getCartId(), null);
  } finally {
    setCartController(null);
  }
});
