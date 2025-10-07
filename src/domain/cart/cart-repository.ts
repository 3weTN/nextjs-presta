import type { Cart } from "@/lib/types";
import type {
  CreateCartInput,
  CreateCartRowInput,
  ModifyCartItemInput,
} from "@/models/cart/cart-model";

export interface CartRepository {
  fetchById(cartId: number): Promise<Cart | null>;
  createCart(
    input?: CreateCartInput,
    initialRows?: CreateCartRowInput[]
  ): Promise<number>;
  addItem(input: ModifyCartItemInput): Promise<Cart>;
  setItemQuantity(input: ModifyCartItemInput): Promise<Cart>;
  removeItem(
    cartId: number,
    productId: number,
    variantId?: number
  ): Promise<Cart>;
  ensureCart(cartId?: number | null): Promise<number>;
}
