export type ProductCategory =
  | 'Notebooks'
  | 'Pens & Writing'
  | 'Art Supplies'
  | 'Desk Essentials';

export type DeliveryMethod =
  | 'birgunj_express'
  | 'birgunj_standard'
  | 'store_pickup';

export type PaymentMethod =
  | 'cod'
  | 'whatsapp_esewa_khalti'
  | 'store_pay';

export type OrderStatus =
  | 'received'
  | 'confirmed'
  | 'packed'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  description: string;
  priceNpr: number;
  stock: number;
  lowStockThreshold: number;
  unit: string;
  specs: string;
  imageUrl: string;
  featured: boolean;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  sku: string;
  unitPriceNpr: number;
  quantity: number;
}

export interface Order {
  id: string;
  trackingCode: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  deliveryArea: string;
  deliveryAddress: string;
  deliveryMethod: DeliveryMethod;
  paymentMethod: PaymentMethod;
  notes: string;
  items: OrderItem[];
  subtotalNpr: number;
  deliveryFeeNpr: number;
  totalNpr: number;
  status: OrderStatus;
  whatsappSent: boolean;
  createdAt: string;
  updatedAt: string;
  source?: 'cloud' | 'local';
}

export interface OrderTracking {
  trackingCode: string;
  orderId: string;
  userId: string;
  status: OrderStatus;
  deliveryMethod: DeliveryMethod;
  deliveryArea: string;
  itemCount: number;
  itemSummary: string;
  totalNpr: number;
  estimatedDelivery: string;
  createdAt: string;
  updatedAt: string;
  source?: 'cloud' | 'local';
}

export interface CheckoutFormInput {
  customerName: string;
  customerPhone: string;
  deliveryArea: string;
  deliveryAddress: string;
  deliveryMethod: DeliveryMethod;
  paymentMethod: PaymentMethod;
  notes: string;
}

export interface ProductFormInput {
  id?: string;
  sku: string;
  name: string;
  category: ProductCategory;
  description: string;
  priceNpr: number;
  stock: number;
  lowStockThreshold: number;
  unit: string;
  specs: string;
  imageUrl: string;
  featured: boolean;
  active: boolean;
}

export type AppView = 'shop' | 'track' | 'support' | 'admin';
