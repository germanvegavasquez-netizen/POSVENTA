// Domain entities based on the user's database structure description

export type PaymentMethod = string; 

export interface Product {
  id: string;
  name: string;
  category: string;
  price1: number; // General (Menudeo)
  price2: number; // Mayoreo
  price3: number; // Especial / VIP
  cost: number;   // Precio Compra
  stock: number;
  minStock: number;
  wholesaleMinQty: number; // Cantidad mínima para activar precio 2 automáticamente
  barcode: string;
  image: string;
}

export interface CartItem extends Product {
  quantity: number;
  appliedPrice: number; 
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  address?: string;
  taxId?: string; 
}

export interface Sale {
  id: string;
  date: string;
  total: number;
  items: CartItem[];
  paymentMethod: PaymentMethod;
  cashierName: string;
  currency: string;
  customerName?: string;
  customerId?: string;
  status?: 'COMPLETED' | 'REFUNDED'; // New field for refunds
  sessionId?: string; // LINK TO CASH SESSION
}

export interface Category {
  id: string;
  name: string;
  icon: string; 
}

export interface DashboardStats {
  totalSales: number;
  totalOrders: number;
  totalProfit: number;
  lowStockCount: number;
}

export interface StoreConfig {
  name: string;
  address: string;
  phone: string;
  currencySymbol: string;
  currencyCode: string; 
  taxRate: number;
  logoUrl?: string; 
  paymentMethods: string[]; 
}

export type MovementType = 'ENTRY' | 'EXIT' | 'ADJUSTMENT' | 'SALE' | 'REFUND';

export interface StockMovement {
  id: string;
  date: string;
  productId: string;
  productName: string;
  type: MovementType;
  quantity: number;
  reason: string;
  user: string;
}

// --- NEW TYPES FOR USERS & CASH CONTROL ---

export type UserRole = 'ADMIN' | 'CASHIER' | 'INVENTORY';

export interface User {
  id: string;
  username: string;
  password?: string; // In a real app, this should be hashed
  fullName: string;
  role: UserRole;
  permissions: string[]; // List of module IDs they can access
  isActive: boolean;
}

export interface CashSession {
  id: string;
  userId: string;
  userName: string;
  openDate: string;
  closeDate?: string;
  initialAmount: number;
  finalAmount?: number; // Declared by cashier
  systemAmount?: number; // Calculated by system (initial + cash sales)
  salesCount: number;
  totalSales: number; // Total money in
  status: 'OPEN' | 'CLOSED';
  notes?: string;
  shift?: 'Mañana' | 'Tarde' | 'Noche'; // Added Shift field
}