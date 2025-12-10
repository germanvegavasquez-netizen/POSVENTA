import { Category, Product, Sale, StoreConfig, StockMovement, Customer, User } from './types';

export const DEFAULT_CONFIG: StoreConfig = {
  name: "Mi Tienda POS",
  address: "Av. Larco 123, Miraflores, Lima",
  phone: "01-234-5678",
  currencySymbol: "S/",
  currencyCode: "PEN",
  taxRate: 0.18, // IGV Perú
  logoUrl: "https://cdn-icons-png.flaticon.com/512/869/869636.png", 
  paymentMethods: ['Efectivo', 'Yape', 'Plin', 'Visa', 'Mastercard']
};

export const MOCK_CATEGORIES: Category[] = [
  { id: 'all', name: 'Todos', icon: 'LayoutGrid' },
  { id: 'electronics', name: 'Electrónica', icon: 'Cpu' },
  { id: 'clothing', name: 'Ropa', icon: 'Shirt' },
  { id: 'groceries', name: 'Abarrotes', icon: 'ShoppingBasket' },
  { id: 'services', name: 'Servicios', icon: 'Zap' },
];

export const MOCK_USERS: User[] = [
  {
    id: 'u1',
    username: 'ADMIN',
    password: 'ADMIN123',
    fullName: 'Administrador Principal',
    role: 'ADMIN',
    permissions: ['pos', 'dashboard', 'inventory', 'categories', 'customers', 'reports', 'settings', 'users', 'cash_control'],
    isActive: true
  },
  {
    id: 'u2',
    username: 'cajero',
    password: '123',
    fullName: 'Juan Cajero',
    role: 'CASHIER',
    permissions: ['pos', 'customers', 'cash_control'], // Limited access
    isActive: true
  }
];

export const MOCK_CUSTOMERS: Customer[] = [
  { id: '1', name: 'Cliente General', email: 'general@tienda.com', phone: '000000000', taxId: '00000000' },
  { id: '2', name: 'Juan Quispe', email: 'juan@gmail.com', phone: '987654321', address: 'Calle Lima 123', taxId: '45876543' },
  { id: '3', name: 'Empresa SAC', email: 'contacto@empresa.pe', phone: '014445555', address: 'Av. Industrial 500', taxId: '20123456789' },
];

export const MOCK_PRODUCTS: Product[] = [
  {
    id: '1',
    name: 'Auriculares Bluetooth Pro',
    category: 'electronics',
    price1: 120.00,
    price2: 110.00,
    price3: 95.00,
    cost: 80.00,
    stock: 15,
    minStock: 5,
    wholesaleMinQty: 3,
    barcode: '7501234567890',
    image: 'https://picsum.photos/200/200?random=1',
  },
  {
    id: '2',
    name: 'Camiseta Básica Algodón',
    category: 'clothing',
    price1: 25.00,
    price2: 22.00,
    price3: 18.00,
    cost: 10.00,
    stock: 50,
    minStock: 10,
    wholesaleMinQty: 6,
    barcode: '7501234567891',
    image: 'https://picsum.photos/200/200?random=2',
  },
  {
    id: '3',
    name: 'Gaseosa 600ml',
    category: 'groceries',
    price1: 3.50,
    price2: 3.00,
    price3: 2.80,
    cost: 2.00,
    stock: 100,
    minStock: 20,
    wholesaleMinQty: 12,
    barcode: '7501234567892',
    image: 'https://picsum.photos/200/200?random=3',
  },
  {
    id: '4',
    name: 'Servicio Técnico',
    category: 'services',
    price1: 50.00,
    price2: 45.00,
    price3: 40.00,
    cost: 0.00,
    stock: 9999, 
    minStock: 0,
    wholesaleMinQty: 0,
    barcode: 'SERV001',
    image: 'https://picsum.photos/200/200?random=4',
  },
  {
    id: '5',
    name: 'Monitor 24" IPS',
    category: 'electronics',
    price1: 450.00,
    price2: 430.00,
    price3: 410.00,
    cost: 350.00,
    stock: 4,
    minStock: 3,
    wholesaleMinQty: 2,
    barcode: '7501234567893',
    image: 'https://picsum.photos/200/200?random=5',
  },
  {
    id: '6',
    name: 'Jeans Slim Fit',
    category: 'clothing',
    price1: 60.00,
    price2: 55.00,
    price3: 48.00,
    cost: 30.00,
    stock: 20,
    minStock: 5,
    wholesaleMinQty: 3,
    barcode: '7501234567894',
    image: 'https://picsum.photos/200/200?random=6',
  },
];

export const MOCK_SALES_HISTORY: Sale[] = [
  {
    id: 'ORD-001',
    date: '2023-10-25 10:30',
    total: 145.00,
    items: [],
    paymentMethod: 'Efectivo',
    cashierName: 'Juan Cajero',
    currency: 'PEN',
    customerName: 'Cliente General',
    status: 'COMPLETED'
  },
  {
    id: 'ORD-002',
    date: '2023-10-25 11:15',
    total: 350.00,
    items: [],
    paymentMethod: 'Visa',
    cashierName: 'Maria G.',
    currency: 'PEN',
    customerName: 'Cliente General',
    status: 'COMPLETED'
  },
];

export const MOCK_MOVEMENTS: StockMovement[] = [
  { id: 'MV-1', date: '2023-10-26 09:00', productId: '3', productName: 'Gaseosa', type: 'ENTRY', quantity: 50, reason: 'Compra Proveedor', user: 'Admin' },
  { id: 'MV-2', date: '2023-10-26 10:30', productId: '1', productName: 'Auriculares Pro', type: 'SALE', quantity: 1, reason: 'Venta #ORD-001', user: 'Juan' },
  { id: 'MV-3', date: '2023-10-26 14:00', productId: '2', productName: 'Camiseta Básica', type: 'ADJUSTMENT', quantity: -2, reason: 'Merma/Daño', user: 'Admin' },
];