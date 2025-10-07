import type { CartRepository } from "@/domain/cart/cart-repository";
import type { CartSession } from "@/domain/cart/cart-session";
import type { Cart } from "@/lib/types";
import type {
  CreateCartInput,
  CreateCartRowInput,
} from "@/models/cart/cart-model";

interface ModifyCartPayload {
  productId: number;
  variantId?: number;
  quantity?: number;
}

interface CreateCartPayload extends CreateCartInput {
  initialRows?: CreateCartRowInput[];
}

export class CartController {
  constructor(
    private readonly repository: CartRepository,
    private readonly session: CartSession
  ) {}

  async fetchById(cartId: number): Promise<Cart | null> {
    return this.repository.fetchById(cartId);
  }

  async fetchCurrent(): Promise<Cart | null> {
    const cartId = await this.session.getCartId();
    if (!cartId) {
      return null;
    }

    const cart = await this.repository.fetchById(cartId);
    if (!cart) {
      await this.session.clear();
      return null;
    }
    return cart;
  }

  async createCart({
    initialRows = [],
    ...input
  }: CreateCartPayload = {}): Promise<Cart> {
    const newCartId = await this.repository.createCart(input, initialRows);
    await this.session.setCartId(newCartId);
    const cart = await this.repository.fetchById(newCartId);
    if (!cart) {
      throw new Error("Failed to load cart after creation.");
    }
    return cart;
  }

  async addToCart({
    productId,
    variantId,
    quantity = 1,
  }: ModifyCartPayload): Promise<Cart> {
    const existingId = await this.session.getCartId();

    if (existingId) {
      const cart = await this.repository.addItem({
        cartId: existingId,
        productId,
        variantId,
        quantity,
      });
      await this.session.setCartId(cart.id);
      return cart;
    }

    const cart = await this.createCart({
      initialRows: [
        {
          productId,
          variantId,
          quantity,
          addressDeliveryId: 0,
        },
      ],
    });
    return cart;
  }

  async setCartItemQuantity({
    productId,
    variantId,
    quantity = 1,
  }: ModifyCartPayload): Promise<Cart> {
    const cartId = await this.session.getCartId();
    if (!cartId) {
      throw new Error("Cannot update quantity without an active cart.");
    }

    try {
      const cart = await this.repository.setItemQuantity({
        cartId,
        productId,
        variantId,
        quantity,
      });
      await this.session.setCartId(cart.id);
      return cart;
    } catch (error) {
      if (
        error instanceof Error &&
        "status" in error &&
        (error as { status: number }).status === 404
      ) {
        await this.session.clear();
        throw new Error("Cart not found. It may have been cleared.");
      }
      throw error;
    }
  }

  async removeFromCart(
    productId: number,
    variantId?: number
  ): Promise<Cart | null> {
    const cartId = await this.session.getCartId();
    if (!cartId) {
      return null;
    }

    const cart = await this.repository.removeItem(
      cartId,
      productId,
      variantId
    );
    if (!cart || cart.items.length === 0) {
      await this.session.clear();
      return null;
    }

    await this.session.setCartId(cart.id);
    return cart;
  }

  async ensureCart(cartId?: number | null): Promise<number> {
    return this.repository.ensureCart(cartId);
  }
}
