import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  Trash2, 
  Plus, 
  Minus, 
  CreditCard, 
  ShoppingBag,
  User,
  X,
  Check,
  Tag,
  Lock,
  Keyboard,
  ArrowRight,
  FileDown,
  Ban
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { Product, CartItem, PaymentMethod, StoreConfig, Category, Customer, CashSession } from '../types';

interface POSProps {
  config: StoreConfig;
  products: Product[];
  categories: Category[];
  customers: Customer[];
  cashSession: CashSession | null;
  onProcessSale: (items: CartItem[], total: number, method: PaymentMethod, customer: Customer) => void;
}

const POS: React.FC<POSProps> = ({ config, products, categories, customers, cashSession, onProcessSale }) => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod>(config.paymentMethods[0] || 'Efectivo');
  
  // Customer Selection State
  const [selectedCustomer, setSelectedCustomer] = useState<Customer>(customers[0]); // Default to General
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');

  // Price Tier State (1, 2, 3)
  const [priceTier, setPriceTier] = useState<1 | 2 | 3>(1);

  // --- Logic ---

  const isSessionClosed = !cashSession || cashSession.status === 'CLOSED';

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in an input
      if (document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement) {
        return;
      }

      switch (e.key) {
        case '+':
          if (cart.length > 0) {
            e.preventDefault();
            const lastItem = cart[cart.length - 1];
            // Validate stock before increasing via keyboard
            const originalProduct = products.find(p => p.id === lastItem.id);
            if (originalProduct && lastItem.quantity < originalProduct.stock) {
                 updateQuantity(lastItem.id, 1);
            }
          }
          break;
        case '-':
          if (cart.length > 0) {
            e.preventDefault();
            const lastItem = cart[cart.length - 1];
            updateQuantity(lastItem.id, -1);
          }
          break;
        case 'F9':
          e.preventDefault();
          if (cart.length > 0 && !isSessionClosed) {
            setShowPaymentModal(true);
          }
          break;
        case 'Escape':
          setShowPaymentModal(false);
          setShowCustomerModal(false);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart, isSessionClosed, products]);

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            p.barcode.includes(searchTerm);
      const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchTerm, selectedCategory, products]);

  const filteredCustomers = useMemo(() => {
    return customers.filter(c => 
       c.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
       c.taxId?.toLowerCase().includes(customerSearch.toLowerCase())
    );
  }, [customers, customerSearch]);

  // Helper to calculate price based on quantity (Automatic Wholesale) or manual override
  const calculateItemPrice = (product: Product, quantity: number, currentGlobalTier: 1 | 2 | 3): number => {
     // If user manually selected "Especial" (Tier 3), priority goes to manual selection
     if (currentGlobalTier === 3) return product.price3;
     
     // If user manually selected "Mayoreo" (Tier 2), priority goes to manual selection
     if (currentGlobalTier === 2) return product.price2;

     // Default (Tier 1): Check for automatic wholesale trigger
     if (product.wholesaleMinQty > 0 && quantity >= product.wholesaleMinQty) {
        return product.price2;
     }
     
     return product.price1;
  };

  // Logic: When Global Tier changes, update all items only if they match the strict tier logic
  useEffect(() => {
    setCart(prevCart => prevCart.map(item => {
      // Find original product to get all price data
      const originalProduct = products.find(p => p.id === item.id);
      if(!originalProduct) return item;

      return {
        ...item,
        appliedPrice: calculateItemPrice(originalProduct, item.quantity, priceTier)
      };
    }));
  }, [priceTier, products]);

  const addToCart = (product: Product) => {
    if (isSessionClosed) return;
    if (product.stock <= 0) return; // Prevent adding if no stock
    
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      
      if (existing) {
        // Prevent adding more than available stock
        if (existing.quantity >= product.stock) {
            alert("No hay suficiente stock disponible.");
            return prev;
        }

        const newQuantity = existing.quantity + 1;
        const newPrice = calculateItemPrice(product, newQuantity, priceTier);
        return prev.map(item => 
          item.id === product.id 
            ? { ...item, quantity: newQuantity, appliedPrice: newPrice } 
            : item
        );
      }
      
      const initialPrice = calculateItemPrice(product, 1, priceTier);
      return [...prev, { ...product, quantity: 1, appliedPrice: initialPrice }];
    });
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const originalProduct = products.find(p => p.id === id);
        if (!originalProduct) return item;

        // Check stock limit when increasing
        if (delta > 0 && item.quantity >= originalProduct.stock) {
            return item; 
        }

        const newQty = Math.max(1, item.quantity + delta);
        const newPrice = calculateItemPrice(originalProduct, newQty, priceTier);
        return { ...item, quantity: newQty, appliedPrice: newPrice };
      }
      return item;
    }));
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const clearCart = () => {
    if (cart.length === 0) return;
    if (window.confirm("¿Estás seguro que deseas cancelar la venta actual y vaciar el carrito?")) {
      setCart([]);
      setPriceTier(1);
      setSelectedCustomer(customers[0]);
    }
  };

  const subtotal = cart.reduce((acc, item) => acc + (item.appliedPrice * item.quantity), 0);
  const tax = subtotal * config.taxRate;
  const total = subtotal + tax;

  const handlePayment = () => {
    onProcessSale(cart, total, selectedPaymentMethod, selectedCustomer);
    setCart([]);
    setShowPaymentModal(false);
    setSelectedCustomer(customers[0]); // Reset to general customer
    setPriceTier(1); // Reset price tier
  };

  const handleDownloadPdf = () => {
    if (cart.length === 0) return;

    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [80, 200]
      });

      const pageWidth = 80;
      const margin = 5;
      let y = 10;

      // Helper
      const centerText = (text: string, size: number = 10, bold: boolean = false) => {
        doc.setFontSize(size);
        doc.setFont('helvetica', bold ? 'bold' : 'normal');
        const textWidth = doc.getTextWidth(text);
        doc.text(text, (pageWidth - textWidth) / 2, y);
        y += 5;
      };

      // --- LOGO ---
      if (config.logoUrl) {
        try {
          const logoWidth = 25;
          const logoHeight = 25; 
          const x = (pageWidth - logoWidth) / 2;
          doc.addImage(config.logoUrl, 'PNG', x, y, logoWidth, logoHeight);
          y += logoHeight + 2;
        } catch (err) {
          console.warn("Error agregando logo al PDF", err);
        }
      }

      // Header
      if (config.name) centerText(config.name, 12, true);
      y += 2;
      centerText("COTIZACIÓN", 10, true);
      y += 5;
      
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text(`Fecha: ${new Date().toLocaleString()}`, margin, y);
      y += 5;
      
      if (selectedCustomer.id !== '1') {
         doc.text(`Cliente: ${selectedCustomer.name}`, margin, y);
         y += 5;
      }

      // Divider
      doc.line(margin, y, pageWidth - margin, y);
      y += 5;

      // Items
      cart.forEach(item => {
        const totalItem = item.appliedPrice * item.quantity;
        const name = item.name.length > 20 ? item.name.substring(0, 20) + '...' : item.name;
        
        doc.text(`${item.quantity} x ${name}`, margin, y);
        const priceText = `${config.currencySymbol}${totalItem.toFixed(2)}`;
        doc.text(priceText, pageWidth - margin - doc.getTextWidth(priceText), y);
        y += 5;
      });

      // Divider
      doc.line(margin, y, pageWidth - margin, y);
      y += 5;

      // Total
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text(`TOTAL: ${config.currencySymbol}${total.toFixed(2)}`, margin, y);
      
      doc.save(`Cotizacion_${Date.now()}.pdf`);
    } catch (e) {
      console.error(e);
      alert("Error generando PDF");
    }
  };

  // --- Render ---

  return (
    <div className="flex h-full bg-gray-100 overflow-hidden relative">
      {/* Block Screen if Session Closed - Z-Index Increased to 45 to cover sidebar properly if needed, but below modals */}
      {isSessionClosed && (
         <div className="absolute inset-0 bg-slate-900/80 z-[45] backdrop-blur-sm flex flex-col items-center justify-center text-white p-4 text-center animate-[fade-in_0.3s]">
            <div className="bg-red-500/20 p-6 rounded-full mb-6 ring-4 ring-red-500/30">
               <Lock className="w-16 h-16 text-red-400" />
            </div>
            <h2 className="text-3xl font-bold mb-3">CAJA CERRADA</h2>
            <p className="text-gray-300 max-w-md mb-8 text-lg">
               Para realizar ventas, es necesario realizar la apertura de caja e ingresar el fondo inicial.
            </p>
            {/* Note: This button relies on the user knowing to click the Cash Control tab, 
                or we could inject a navigation function if available. For now, visual guidance. */}
            <div className="flex flex-col items-center gap-2 text-sm text-gray-400">
               <p>Ve al módulo de <strong className="text-white">Caja</strong> en el menú lateral</p>
            </div>
         </div>
      )}

      {/* Left Side: Product Grid */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header / Search */}
        <div className="bg-white p-4 shadow-sm z-10">
          <div className="flex gap-4 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Buscar producto (Nombre, Código de barras)..."
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                autoFocus
                disabled={isSessionClosed}
              />
            </div>
          </div>
          
          <div className="flex items-center justify-between mb-2">
            {/* Categories */}
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide flex-1 mr-4">
              {categories.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`flex items-center px-4 py-2 rounded-full whitespace-nowrap transition-colors text-sm
                    ${selectedCategory === cat.id 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Price Tier Selector */}
            <div className="flex bg-gray-100 rounded-lg p-1 border border-gray-200 flex-shrink-0">
               {[
                 { id: 1, label: 'Auto / Menudeo' },
                 { id: 2, label: 'Mayoreo Forzado' },
                 { id: 3, label: 'Especial' }
               ].map((tier) => (
                 <button
                   key={tier.id}
                   onClick={() => setPriceTier(tier.id as 1|2|3)}
                   className={`px-3 py-1 text-sm font-medium rounded-md transition-all ${
                     priceTier === tier.id ? 'bg-white shadow text-blue-600 ring-1 ring-blue-100' : 'text-gray-500 hover:text-gray-700'
                   }`}
                   title={tier.id === 1 ? 'Automático según cantidad' : `Forzar precio ${tier.label}`}
                 >
                   {tier.label}
                 </button>
               ))}
            </div>
          </div>
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredProducts.map(product => {
              const hasStock = product.stock > 0;
              return (
              <div 
                key={product.id}
                onClick={() => hasStock && addToCart(product)}
                className={`
                  bg-white rounded-xl p-3 shadow-sm flex flex-col border relative group
                  ${hasStock 
                    ? 'hover:shadow-md transition-shadow cursor-pointer hover:border-blue-300' 
                    : 'opacity-60 cursor-not-allowed border-gray-100 grayscale-[0.8] bg-gray-50'
                  }
                `}
              >
                {/* Out of Stock Overlay */}
                {!hasStock && (
                   <div className="absolute inset-0 z-20 flex items-center justify-center rounded-xl pointer-events-none">
                      <div className="bg-gray-900/80 text-white px-4 py-1.5 rounded-full text-xs font-bold shadow-lg flex items-center transform -rotate-6 border border-gray-600">
                        <Ban className="w-3 h-3 mr-1.5" />
                        AGOTADO
                      </div>
                   </div>
                )}

                <div className="h-32 bg-gray-100 rounded-lg mb-3 overflow-hidden relative">
                   <img 
                      src={product.image} 
                      alt={product.name} 
                      className="w-full h-full object-cover" 
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://via.placeholder.com/200?text=No+Image';
                      }}
                   />
                   {hasStock && product.stock <= product.minStock && (
                     <div className="absolute inset-0 bg-red-500/10 pointer-events-none flex items-center justify-center">
                        <span className="bg-red-600 text-white text-[10px] px-2 py-0.5 rounded-full font-bold shadow-sm absolute bottom-2">Poco Stock</span>
                     </div>
                   )}
                   {hasStock && product.wholesaleMinQty > 0 && (
                     <div className="absolute top-1 right-1 bg-blue-600 text-white text-[10px] px-1.5 py-0.5 rounded font-bold shadow-sm">
                       Mayoreo &gt; {product.wholesaleMinQty}
                     </div>
                   )}
                </div>
                <h3 className="font-semibold text-gray-800 text-sm leading-tight mb-1">{product.name}</h3>
                <div className="flex justify-between items-end mt-auto">
                   <span className={`text-xs ${!hasStock ? 'text-gray-400 font-medium' : (product.stock <= product.minStock ? 'text-red-500 font-bold' : 'text-gray-500')}`}>
                     {product.stock} disponibles
                   </span>
                   <div className="text-right">
                     <span className={`font-bold block ${!hasStock ? 'text-gray-400' : 'text-blue-600'}`}>{config.currencySymbol}{product.price1.toFixed(2)}</span>
                   </div>
                </div>
              </div>
            )})}
          </div>
        </div>
      </div>

      {/* Right Side: Cart */}
      <div className="w-96 bg-white shadow-xl flex flex-col h-full border-l border-gray-200 z-50">
        {/* Customer Header */}
        <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
          <div className="flex items-center gap-3 text-gray-700 truncate flex-1">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
               <User className="w-5 h-5 text-blue-600" />
            </div>
            <div className="flex flex-col truncate">
                <span className="font-semibold text-sm truncate">{selectedCustomer.name}</span>
                <span className="text-xs text-gray-500 truncate">{selectedCustomer.taxId || 'Público General'}</span>
            </div>
          </div>
          <button 
             onClick={() => setShowCustomerModal(true)}
             disabled={isSessionClosed}
             className="text-blue-600 text-xs font-bold hover:underline ml-2 whitespace-nowrap disabled:opacity-50"
          >
            CAMBIAR
          </button>
        </div>

        {/* Shortcuts Hint */}
        <div className="bg-blue-50 px-4 py-1 text-[10px] text-blue-600 flex justify-between">
           <span><strong>+</strong> Sumar</span>
           <span><strong>-</strong> Restar</span>
           <span><strong>F9</strong> Cobrar</span>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400">
              <ShoppingBag className="w-16 h-16 mb-4 opacity-20" />
              <p>El carrito está vacío</p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.id} className="flex gap-3">
                <div className="w-16 h-16 bg-gray-100 rounded-md overflow-hidden flex-shrink-0 relative">
                  <img 
                    src={item.image} 
                    alt="" 
                    className="w-full h-full object-cover" 
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://via.placeholder.com/200?text=No+Image';
                    }}
                  />
                </div>
                <div className="flex-1 flex flex-col justify-between">
                  <div className="flex justify-between items-start">
                    <h4 className="text-sm font-medium text-gray-900 line-clamp-2">{item.name}</h4>
                    <span className="font-semibold text-gray-900">{config.currencySymbol}{(item.appliedPrice * item.quantity).toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center border rounded-lg bg-gray-50">
                      <button 
                        onClick={(e) => { e.stopPropagation(); updateQuantity(item.id, -1); }}
                        className="p-1 hover:bg-gray-200 rounded-l-lg"
                      >
                        <Minus className="w-4 h-4 text-gray-600" />
                      </button>
                      <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                      <button 
                         onClick={(e) => { e.stopPropagation(); updateQuantity(item.id, 1); }}
                         className="p-1 hover:bg-gray-200 rounded-r-lg"
                      >
                        <Plus className="w-4 h-4 text-gray-600" />
                      </button>
                    </div>
                    <button 
                      onClick={(e) => { e.stopPropagation(); removeFromCart(item.id); }}
                      className="text-red-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center mt-1 space-x-2">
                    {/* Badge Price Type */}
                    {item.appliedPrice === item.price2 && (
                       <span className="text-[10px] bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded font-bold flex items-center">
                         <Tag className="w-3 h-3 mr-1" /> MAYOREO
                       </span>
                    )}
                     {item.appliedPrice === item.price3 && (
                       <span className="text-[10px] bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded font-bold flex items-center">
                         <Tag className="w-3 h-3 mr-1" /> ESPECIAL
                       </span>
                    )}
                    {item.appliedPrice === item.price1 && (
                       <span className="text-[10px] text-gray-400 px-1.5 py-0.5">Menudeo</span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer / Totals */}
        <div className="p-4 bg-gray-50 border-t border-gray-200">
          <div className="space-y-2 mb-4">
            <div className="flex justify-between text-gray-500 text-sm">
              <span>Subtotal</span>
              <span>{config.currencySymbol}{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-gray-500 text-sm">
              <span>Impuestos ({(config.taxRate * 100).toFixed(0)}%)</span>
              <span>{config.currencySymbol}{tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-gray-900 font-bold text-xl pt-2 border-t border-gray-200">
              <span>Total</span>
              <span>{config.currencySymbol}{total.toFixed(2)}</span>
            </div>
          </div>

          <div className="flex gap-2">
             <button 
               onClick={clearCart}
               disabled={cart.length === 0}
               className="p-3 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50 font-medium transition-colors"
               title="Cancelar Venta"
             >
               <Trash2 className="w-5 h-5" />
             </button>
             <button 
               onClick={handleDownloadPdf}
               disabled={cart.length === 0}
               className="p-3 rounded-lg border border-blue-200 text-blue-600 hover:bg-blue-50 disabled:opacity-50 font-medium transition-colors"
               title="Descargar Presupuesto / Cotización"
             >
               <FileDown className="w-5 h-5" />
             </button>
             <button 
               onClick={() => setShowPaymentModal(true)}
               disabled={cart.length === 0}
               className="flex-1 px-4 py-3 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 font-bold shadow-lg shadow-blue-200 flex items-center justify-center transition-colors"
             >
               Cobrar <span className="ml-1 text-[10px] opacity-70 font-normal">(F9)</span>
             </button>
          </div>
        </div>
      </div>

      {/* Payment Modal - Z-Index updated */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-[fade-in-up_0.2s_ease-out]">
            <div className="bg-blue-600 p-6 text-white text-center">
              <span className="block text-blue-100 text-sm uppercase tracking-wider mb-1">Total a Pagar</span>
              <span className="text-4xl font-bold">{config.currencySymbol}{total.toFixed(2)}</span>
              <div className="mt-2 text-blue-200 text-sm">
                 Cliente: {selectedCustomer.name}
              </div>
            </div>
            
            <div className="p-6">
              <h3 className="text-gray-900 font-semibold mb-4">Método de Pago</h3>
              <div className="grid grid-cols-2 gap-3 mb-6 max-h-60 overflow-y-auto">
                {config.paymentMethods.map(method => (
                  <button
                    key={method}
                    onClick={() => setSelectedPaymentMethod(method)}
                    className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all text-center
                      ${selectedPaymentMethod === method 
                        ? 'border-blue-500 bg-blue-50 text-blue-700' 
                        : 'border-gray-100 bg-white text-gray-500 hover:border-gray-200'
                      }`}
                  >
                    <CreditCard className="w-6 h-6 mb-2" />
                    <span className="text-sm font-medium">{method}</span>
                  </button>
                ))}
              </div>

              <button 
                onClick={handlePayment}
                className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-blue-700 transition-colors"
              >
                Confirmar Pago
              </button>
              <button 
                onClick={() => setShowPaymentModal(false)}
                className="w-full mt-3 text-gray-500 py-2 hover:text-gray-700"
              >
                Volver (Esc)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customer Selection Modal - Z-Index updated */}
      {showCustomerModal && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[80vh]">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center">
               <h3 className="font-bold text-gray-800">Seleccionar Cliente</h3>
               <button onClick={() => setShowCustomerModal(false)} className="text-gray-400 hover:text-gray-600">
                 <X className="w-5 h-5" />
               </button>
            </div>
            <div className="p-4 bg-gray-50 border-b border-gray-100">
               <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input 
                    type="text" 
                    placeholder="Buscar por nombre o DNI..." 
                    className="w-full pl-9 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    autoFocus
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                  />
               </div>
            </div>
            <div className="flex-1 overflow-y-auto p-2">
               {filteredCustomers.map(customer => (
                 <button
                   key={customer.id}
                   onClick={() => {
                     setSelectedCustomer(customer);
                     setShowCustomerModal(false);
                     setCustomerSearch('');
                   }}
                   className={`w-full text-left p-3 rounded-lg flex items-center justify-between hover:bg-blue-50 transition-colors border-b border-gray-50 last:border-0
                     ${selectedCustomer.id === customer.id ? 'bg-blue-50 ring-1 ring-blue-200' : ''}
                   `}
                 >
                    <div className="flex items-center">
                       <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 font-bold mr-3 text-xs">
                          {customer.name.substring(0,2).toUpperCase()}
                       </div>
                       <div>
                          <p className="font-medium text-gray-900 text-sm">{customer.name}</p>
                          <p className="text-xs text-gray-500">{customer.taxId || 'Sin DNI'}</p>
                       </div>
                    </div>
                    {selectedCustomer.id === customer.id && <Check className="w-4 h-4 text-blue-600" />}
                 </button>
               ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default POS;