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
import { CartItem, PaymentMethod, StoreConfig, Sale, Product, Customer, Category, User, CashSession } from './types';
import { DEFAULT_CONFIG, MOCK_USERS, MOCK_SALES_HISTORY } from './constants';
import { CheckCircle2, RefreshCw, WifiOff } from 'lucide-react';

// URL de tu API local
const API_URL = 'http://localhost/pos/api';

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
  
  // Mock Data for Auth/History
  const [users, setUsers] = useState<User[]>(MOCK_USERS);
  const [sales, setSales] = useState<Sale[]>(MOCK_SALES_HISTORY);
  
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [connectionError, setConnectionError] = useState(false);
  
  // Cash Session State
  const [cashSession, setCashSession] = useState<CashSession | null>(null);

  // Receipt State
  const [showReceipt, setShowReceipt] = useState<Sale | null>(null);

  // Cargar datos al iniciar
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoadingData(true);
    setConnectionError(false);
    try {
      // Intentamos conectar a la API PHP
      const response = await fetch(`${API_URL}/get_data.php`);
      
      if (response.ok) {
        const data = await response.json();
        
        // Procesar categorías (asegurar que existe 'Todos')
        const cats = data.categories || [];
        if (!cats.find((c: Category) => c.id === 'all')) {
            cats.unshift({ id: 'all', name: 'Todos', icon: 'LayoutGrid' });
        }
        
        setProducts(data.products || []);
        setCustomers(data.customers || []);
        setCategories(cats);
        console.log("Datos cargados correctamente de MySQL");
      } else {
        throw new Error("Respuesta no OK de la API");
      }
    } catch (error) {
      console.error("Error de conexión con la API:", error);
      setConnectionError(true);
      
      // FALLBACK: Usar datos de prueba si falla la API
      const { MOCK_PRODUCTS, MOCK_CATEGORIES, MOCK_CUSTOMERS } = await import('./constants');
      setProducts(MOCK_PRODUCTS);
      setCategories(MOCK_CATEGORIES);
      setCustomers(MOCK_CUSTOMERS);
    } finally {
      setIsLoadingData(false);
    }
  };

  // Handlers
  const handleLogin = (user: User) => {
    setCurrentUser(user);
    setIsAuthenticated(true);
    setActiveTab('pos');
    fetchData(); // Recargar datos al entrar
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setCurrentUser(null);
    setCashSession(null);
    setActiveTab('pos');
  };

  const handleTabChange = (tab: string) => {
    if (tab === 'logout') {
      handleLogout();
    } else {
      setActiveTab(tab);
    }
  };

  // --- CASH CONTROL HANDLERS ---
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

  // --- SALE HANDLERS ---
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

    // 1. Enviar a la API PHP
    try {
        if (!connectionError) {
            const response = await fetch(`${API_URL}/save_sale.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(saleData)
            });
            
            if (!response.ok) {
                const errData = await response.text();
                throw new Error(errData || "Error guardando venta en BD");
            }
            
            // 2. Refrescar datos locales (esto actualiza el stock real desde MySQL)
            await fetchData();
        } else {
             // Simulación local si no hay API
             const newProducts = products.map(p => {
                const soldItem = items.find(i => i.id === p.id);
                if (soldItem) return { ...p, stock: p.stock - soldItem.quantity };
                return p;
             });
             setProducts(newProducts);
        }

    } catch (e) {
        console.error(e);
        alert("Error al guardar en base de datos. Se guardará localmente.");
        // Fallback local
        const newProducts = products.map(p => {
          const soldItem = items.find(i => i.id === p.id);
          if (soldItem) return { ...p, stock: p.stock - soldItem.quantity };
          return p;
        });
        setProducts(newProducts);
    }

    // 3. Update UI State (Historial Local en React)
    const newSaleRecord: Sale = {
      ...saleData,
      date: new Date().toLocaleString(),
      currency: storeConfig.currencyCode,
      status: 'COMPLETED',
      sessionId: cashSession?.status === 'OPEN' ? cashSession.id : undefined
    };
    
    setSales(prev => [...prev, newSaleRecord]);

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

     setSales(prev => prev.map(s => s.id === saleId ? { ...s, status: 'REFUNDED' } : s));

     // Simulación local de devolución de stock
     const newProducts = products.map(p => {
        const item = saleToRefund.items.find(i => i.id === p.id);
        if (item) return { ...p, stock: p.stock + item.quantity };
        return p;
     });
     setProducts(newProducts);
     alert('Venta devuelta localmente.');
  };

  // Inventory CRUD Handlers (Local Only for this example)
  const handleAddProduct = (product: Product) => setProducts(prev => [...prev, product]);
  const handleEditProduct = (product: Product) => setProducts(prev => prev.map(p => p.id === product.id ? product : p));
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
     if (window.confirm('¿DESEA ELIMINAR?')) setUsers(prev => prev.filter(u => u.id !== id));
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

  if (!isAuthenticated) {
    return <Login users={users} onLogin={handleLogin} />;
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar activeTab={activeTab} onTabChange={handleTabChange} currentUser={currentUser} />
      
      <main className="flex-1 relative">
        {/* Sync/Status Indicator */}
        <div className="absolute top-4 right-4 z-50 flex flex-col gap-2 items-end pointer-events-none">
            {isLoadingData && (
            <div className="bg-white/90 backdrop-blur px-3 py-1 rounded-full text-xs font-bold text-blue-600 shadow-sm flex items-center border border-blue-100 animate-pulse">
                <RefreshCw className="w-3 h-3 mr-2 animate-spin" />
                Sincronizando...
            </div>
            )}
            {connectionError && (
                <div className="bg-red-100/90 backdrop-blur px-3 py-1 rounded-full text-xs font-bold text-red-600 shadow-sm flex items-center border border-red-200">
                    <WifiOff className="w-3 h-3 mr-2" />
                    Modo Offline (API Local No Detectada)
                </div>
            )}
        </div>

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