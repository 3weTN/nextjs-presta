export interface Category {
  id: number;
  name: string;
  description?: string;
  slug: string;
  parentId?: number;
  image?: string | null;
}

export interface ProductImage {
  id: number;
  url: string;
  position: number;
}

export interface ProductVariant {
  id: number;
  name: string;
  reference?: string;
  priceWithTax: number;
  priceWithoutTax: number;
  stockQuantity: number;
}

export interface Product {
  id: number;
  name: string;
  shortDescription?: string;
  description?: string;
  slug: string;
  priceWithTax: number;
  priceWithoutTax: number;
  currencyId: number;
  stockQuantity: number;
  coverImage?: string | null;
  images: ProductImage[];
  categories: number[];
  variants: ProductVariant[];
}

export interface CartItem {
  id: number;
  productId: number;
  variantId?: number;
  name: string;
  quantity: number;
  priceWithTax: number;
  priceWithoutTax: number;
  totalWithTax: number;
  totalWithoutTax: number;
  image?: string | null;
}

export interface Cart {
  id: number;
  items: CartItem[];
  currencyId: number;
  totalProductsWithTax: number;
  totalProductsWithoutTax: number;
  totalShippingWithTax: number;
  totalShippingWithoutTax: number;
  totalPaidWithTax: number;
  totalPaidWithoutTax: number;
}

export interface CheckoutAddress {
  firstName: string;
  lastName: string;
  address1: string;
  address2?: string;
  postcode: string;
  city: string;
  countryId: number;
  phone?: string;
  stateId?: number;
}

export interface CheckoutPayload {
  cartId: number;
  customerId?: number;
  deliveryAddress: CheckoutAddress;
  invoiceAddress: CheckoutAddress;
  carrierId?: number;
  paymentModule: string;
  message?: string;
}

