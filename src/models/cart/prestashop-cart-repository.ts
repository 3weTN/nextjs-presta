import type { CartRepository } from "@/domain/cart/cart-repository";
import {
  addCartItem,
  createCart,
  ensureCart,
  fetchCart,
  removeCartItem,
  setCartItemQuantity,
  type CreateCartInput,
  type CreateCartRowInput,
  type ModifyCartItemInput,
} from "./cart-model";

export class PrestashopCartRepository implements CartRepository {
  async fetchById(cartId: number) {
    return fetchCart(cartId);
  }

  async createCart(
    input: CreateCartInput = {},
    initialRows: CreateCartRowInput[] = []
  ) {
    return createCart(input, initialRows);
  }

  async addItem(input: ModifyCartItemInput) {
    return addCartItem(input);
  }

  async setItemQuantity(input: ModifyCartItemInput) {
    return setCartItemQuantity(input);
  }

  async removeItem(
    cartId: number,
    productId: number,
    variantId?: number
  ) {
    return removeCartItem(cartId, productId, variantId);
  }

  async ensureCart(cartId?: number | null) {
    return ensureCart(cartId);
  }
}
