export interface CartSession {
  getCartId(): Promise<number | null>;
  setCartId(cartId: number): Promise<void>;
  clear(): Promise<void>;
}
