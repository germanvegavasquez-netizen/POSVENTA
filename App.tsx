import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import POS from './views/POS';
import Dashboard from './views/Dashboard';
import Inventory from './views/Inventory';
import Reports from './views/Reports';
import Settings from './views/Settings';
import Customers from './views/Customers';
import Categories from './views/Categories';
import Login from './views/Login';
import Users from './views/Users';
import CashControl from './views/CashControl';
import ReceiptModal from './components/ReceiptModal';
import { CartItem, PaymentMethod, StoreConfig, Sale, Product, Customer, Category, User, CashSession, StockMovement } from './types';
import { 
  DEFAULT_CONFIG, 
  MOCK_USERS, 
  MOCK_SALES_HISTORY, 
  MOCK_PRODUCTS, 
  MOCK_CATEGORIES, 
  MOCK_CUSTOMERS,
  MOCK_MOVEMENTS
} from './constants';
import { CheckCircle2, Loader2 } from 'lucide-react';

const App: React.FC = () => {
  // Auth State
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // App State
  const [activeTab, setActiveTab] = useState('pos');
  const [storeConfig, setStoreConfig] = useState<StoreConfig>(DEFAULT_CONFIG);
  const [lastTransaction, setLastTransaction] = useState<{total: number, method: string} | null>(null);
  
  // Data State
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  
  // Cash Session State
  const [cashSession, setCashSession] = useState<CashSession | null>(null);

  // Receipt State
  const [showReceipt, setShowReceipt] = useState<Sale | null>(null);
  
  // Loading State
  const [isInitializing, setIsInitializing] = useState(true);

  // --- PERSISTENCIA LOCAL (SIMULA BASE DE DATOS) ---
  
  // 1. Cargar datos al iniciar
  useEffect(() => {
    const initSystem = async () => {
      setIsInitializing(true);
      await new Promise(resolve => setTimeout(resolve, 600)); // Pequeña simulación de carga

      const load = <T,>(key: string, fallback: T): T => {
        try {
          const item = localStorage.getItem(key);
          return item ? JSON.parse(item) : fallback;
        } catch (e) {
          console.warn(`Error loading ${key}`, e);
          return fallback;
        }
      };

      setProducts(load('pos_products', MOCK_PRODUCTS));
      setCustomers(load('pos_customers', MOCK_CUSTOMERS));
      
      // Asegurar categoría 'Todos'
      const loadedCats = load('pos_categories', MOCK_CATEGORIES);
      if (!loadedCats.find((c: Category) => c.id === 'all')) {
          loadedCats.unshift({ id: 'all', name: 'Todos', icon: 'LayoutGrid' });
      }
      setCategories(loadedCats);
      
      setUsers(load('pos_users', MOCK_USERS));
      setSales(load('pos_sales', MOCK_SALES_HISTORY));
      setMovements(load('pos_movements', MOCK_MOVEMENTS));
      setStoreConfig(load('pos_config', DEFAULT_CONFIG));
      setCashSession(load('pos_session', null)); // Sesión actual

      setIsInitializing(false);
    };

    initSystem();
  }, []);

  // 2. Guardar datos automáticamente cuando cambian
  useEffect(() => { if(!isInitializing) localStorage.setItem('pos_products', JSON.stringify(products)); }, [products, isInitializing]);
  useEffect(() => { if(!isInitializing) localStorage.setItem('pos_customers', JSON.stringify(customers)); }, [customers, isInitializing]);
  useEffect(() => { if(!isInitializing) localStorage.setItem('pos_categories', JSON.stringify(categories)); }, [categories, isInitializing]);
  useEffect(() => { if(!isInitializing) localStorage.setItem('pos_users', JSON.stringify(users)); }, [users, isInitializing]);
  useEffect(() => { if(!isInitializing) localStorage.setItem('pos_sales', JSON.stringify(sales)); }, [sales, isInitializing]);
  useEffect(() => { if(!isInitializing) localStorage.setItem('pos_movements', JSON.stringify(movements)); }, [movements, isInitializing]);
  useEffect(() => { if(!isInitializing) localStorage.setItem('pos_config', JSON.stringify(storeConfig)); }, [storeConfig, isInitializing]);
  useEffect(() => { if(!isInitializing) localStorage.setItem('pos_session', JSON.stringify(cashSession)); }, [cashSession, isInitializing]);


  // --- HANDLERS ---

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    setIsAuthenticated(true);
    setActiveTab('pos');
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setCurrentUser(null);
    // No borramos cashSession aquí para persistir la caja si recarga la página, 
    // pero si quieres que cierre sesión de caja al salir, descomenta:
    // setCashSession(null); 
    setActiveTab('pos');
  };

  const handleTabChange = (tab: string) => {
    if (tab === 'logout') {
      handleLogout();
    } else {
      setActiveTab(tab);
    }
  };

  // --- CASH CONTROL ---
  const handleOpenSession = (amount: number, shift: 'Mañana' | 'Tarde' | 'Noche') => {
    if (!currentUser) return;
    const newSession: CashSession = {
       id: `SES-${Date.now()}`,
       userId: currentUser.id,
       userName: currentUser.fullName,
       openDate: new Date().toLocaleString(),
       initialAmount: amount,
       salesCount: 0,
       totalSales: 0,
       status: 'OPEN',
       shift: shift
    };
    setCashSession(newSession);
  };

  const handleCloseSession = (finalAmount: number, notes: string) => {
    if (!cashSession) return;
    setCashSession({
       ...cashSession,
       closeDate: new Date().toLocaleString(),
       finalAmount: finalAmount,
       notes: notes,
       status: 'CLOSED'
    });
  };

  // --- SALES Logic ---
  const handleProcessSale = async (items: CartItem[], total: number, method: PaymentMethod, customer: Customer) => {
    const newSaleId = `ORD-${Date.now()}`;
    const saleData = {
      id: newSaleId,
      total: total,
      items: items,
      paymentMethod: method,
      cashierName: currentUser?.fullName || 'Unknown',
      customerId: customer.id,
      customerName: customer.name
    };

    // 1. Registrar movimientos de stock (Salida)
    const newMovements: StockMovement[] = items.map(item => ({
       id: `MOV-${Date.now()}-${item.id}`,
       date: new Date().toLocaleString(),
       productId: item.id,
       productName: item.name,
       type: 'SALE',
       quantity: -item.quantity, // Negativo para salida
       reason: `Venta #${newSaleId}`,
       user: currentUser?.username || 'Sistema'
    }));
    setMovements(prev => [...newMovements, ...prev]);

    // 2. Actualizar Stock de Productos
    const newProducts = products.map(p => {
      const soldItem = items.find(i => i.id === p.id);
      if (soldItem) return { ...p, stock: p.stock - soldItem.quantity };
      return p;
    });
    setProducts(newProducts);

    // 3. Guardar Venta
    const newSaleRecord: Sale = {
      ...saleData,
      date: new Date().toLocaleString(),
      currency: storeConfig.currencyCode,
      status: 'COMPLETED',
      sessionId: cashSession?.status === 'OPEN' ? cashSession.id : undefined
    };
    
    setSales(prev => [...prev, newSaleRecord]);

    // 4. Actualizar Caja (si está abierta)
    if (cashSession && cashSession.status === 'OPEN') {
       setCashSession({
          ...cashSession,
          salesCount: cashSession.salesCount + 1,
          totalSales: cashSession.totalSales + total
       });
    }

    setLastTransaction({ total, method });
    setTimeout(() => setLastTransaction(null), 3000);
    setShowReceipt(newSaleRecord);
  };

  const handleRefundSale = (saleId: string) => {
     const saleToRefund = sales.find(s => s.id === saleId);
     if (!saleToRefund || saleToRefund.status === 'REFUNDED') return;

     // 1. Marcar venta como devuelta
     setSales(prev => prev.map(s => s.id === saleId ? { ...s, status: 'REFUNDED' } : s));

     // 2. Generar movimientos de retorno (Entrada)
     const refundMovements: StockMovement[] = saleToRefund.items.map(item => ({
        id: `REF-${Date.now()}-${item.id}`,
        date: new Date().toLocaleString(),
        productId: item.id,
        productName: item.name,
        type: 'REFUND', // Tipo nuevo o usar ENTRY con razón específica
        quantity: item.quantity,
        reason: `Devolución Venta #${saleId}`,
        user: currentUser?.username || 'Sistema'
     }));
     setMovements(prev => [...refundMovements, ...prev]);

     // 3. Devolver stock a productos
     const newProducts = products.map(p => {
        const item = saleToRefund.items.find(i => i.id === p.id);
        if (item) return { ...p, stock: p.stock + item.quantity };
        return p;
     });
     setProducts(newProducts);

     alert('Venta devuelta correctamente. Stock restaurado.');
  };

  // --- CRUD Handlers ---
  const handleAddProduct = (product: Product) => {
     setProducts(prev => [...prev, product]);
     // Opcional: Registrar movimiento de entrada inicial
     setMovements(prev => [{
        id: `INI-${Date.now()}`,
        date: new Date().toLocaleString(),
        productId: product.id,
        productName: product.name,
        type: 'ENTRY',
        quantity: product.stock,
        reason: 'Inventario Inicial',
        user: currentUser?.username || 'Sistema'
     }, ...prev]);
  };
  
  const handleEditProduct = (product: Product) => {
      // Detectar cambio de stock manual para registrar ajuste (Opcional, simplificado aquí)
      setProducts(prev => prev.map(p => p.id === product.id ? product : p));
  };
  
  const handleDeleteProduct = (id: string) => {
    if (window.confirm('¿Eliminar producto?')) setProducts(prev => prev.filter(p => p.id !== id));
  };

  const handleAddCustomer = (customer: Customer) => setCustomers(prev => [...prev, customer]);
  const handleEditCustomer = (customer: Customer) => setCustomers(prev => prev.map(c => c.id === customer.id ? customer : c));
  const handleDeleteCustomer = (id: string) => {
    if (window.confirm('¿Eliminar cliente?')) setCustomers(prev => prev.filter(c => c.id !== id));
  };

  const handleAddCategory = (category: Category) => setCategories(prev => [...prev, category]);
  const handleDeleteCategory = (id: string) => {
     if (window.confirm('¿Eliminar categoría?')) setCategories(prev => prev.filter(c => c.id !== id));
  };

  const handleAddUser = (user: User) => setUsers(prev => [...prev, user]);
  const handleEditUser = (user: User) => setUsers(prev => prev.map(u => u.id === user.id ? user : u));
  const handleDeleteUser = (id: string) => {
     if (window.confirm('¿DESEA ELIMINAR USUARIO?')) setUsers(prev => prev.filter(u => u.id !== id));
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'pos':
        return (
          <POS 
            config={storeConfig} 
            products={products} 
            customers={customers}
            categories={categories}
            cashSession={cashSession}
            onProcessSale={handleProcessSale} 
          />
        );
      case 'dashboard':
        return <Dashboard config={storeConfig} />;
      case 'inventory':
        return (
          <Inventory 
            products={products}
            categories={categories}
            onAddProduct={handleAddProduct}
            onEditProduct={handleEditProduct}
            onDeleteProduct={handleDeleteProduct}
            currencySymbol={storeConfig.currencySymbol}
          />
        );
      case 'customers':
        return (
          <Customers 
            customers={customers}
            onAddCustomer={handleAddCustomer}
            onEditCustomer={handleEditCustomer}
            onDeleteCustomer={handleDeleteCustomer}
          />
        );
      case 'categories':
        return (
          <Categories 
            categories={categories}
            onAddCategory={handleAddCategory}
            onDeleteCategory={handleDeleteCategory}
          />
        );
      case 'reports':
        return (
          <Reports 
            config={storeConfig} 
            sales={sales} 
            movements={movements}
            onRefundSale={handleRefundSale}
            onViewTicket={(sale) => setShowReceipt(sale)} 
          />
        );
      case 'settings':
        return <Settings config={storeConfig} onUpdateConfig={setStoreConfig} />;
      case 'users':
        return <Users users={users} onAddUser={handleAddUser} onEditUser={handleEditUser} onDeleteUser={handleDeleteUser} />;
      case 'cash_control':
        return (
           <CashControl 
             currentUser={currentUser!} 
             currentSession={cashSession} 
             onOpenSession={handleOpenSession} 
             onCloseSession={handleCloseSession}
             todaysSales={sales} 
             config={storeConfig}
           />
        );
      default:
        return null;
    }
  };

  // Loading Screen
  if (isInitializing) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-gray-50">
        <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
        <h2 className="text-xl font-bold text-gray-800">Iniciando Sistema</h2>
        <p className="text-gray-500 text-sm">Cargando base de datos local...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login users={users} onLogin={handleLogin} />;
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar activeTab={activeTab} onTabChange={handleTabChange} currentUser={currentUser} />
      
      <main className="flex-1 relative">
        {renderContent()}

        {lastTransaction && !showReceipt && (
          <div className="absolute top-6 left-1/2 -translate-x-1/2 bg-gray-900 text-white px-6 py-4 rounded-xl shadow-2xl flex items-center animate-[fade-in-down_0.3s_ease-out] z-40">
            <div className="bg-green-500 rounded-full p-1 mr-4">
              <CheckCircle2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h4 className="font-bold text-lg">Venta Exitosa</h4>
              <p className="text-gray-300 text-sm">
                Cobrado {storeConfig.currencySymbol}{lastTransaction.total.toFixed(2)} vía {lastTransaction.method}
              </p>
            </div>
          </div>
        )}

        {showReceipt && (
          <ReceiptModal 
            sale={showReceipt} 
            config={storeConfig} 
            onClose={() => setShowReceipt(null)} 
          />
        )}
      </main>
    </div>
  );
};

export default App;