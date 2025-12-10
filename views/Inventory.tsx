import React, { useState, useMemo, useEffect } from 'react';
import { Product, Category } from '../types';
import { Edit, Trash2, Plus, Search, Filter, X, Save, Image as ImageIcon, DollarSign, Package, Check, Loader2 } from 'lucide-react';

interface InventoryProps {
  products: Product[];
  categories: Category[];
  onAddProduct: (product: Product) => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
  currencySymbol: string;
}

const Inventory: React.FC<InventoryProps> = ({ 
  products, 
  categories,
  onAddProduct, 
  onEditProduct, 
  onDeleteProduct,
  currencySymbol 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  
  // Estados para Auto-Guardado
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  // Form State: Usamos 'any' en los valores numéricos para permitir strings temporales
  const initialFormState: any = {
    id: '',
    name: '',
    category: '',
    price1: '',
    price2: '',
    price3: '',
    cost: '',
    stock: '',
    minStock: '',
    wholesaleMinQty: '',
    barcode: '',
    image: 'https://picsum.photos/200/200?random=100',
  };
  const [formData, setFormData] = useState<any>(initialFormState);

  // Efecto para AUTO-GUARDADO (Debounce)
  useEffect(() => {
    // Solo auto-guardar si estamos EDITANDO un producto existente
    if (!editingProduct || !isModalOpen) return;

    setSaveStatus('saving');

    const timer = setTimeout(() => {
        // Lógica de limpieza y guardado
        const cleanNumber = (val: any) => {
            const num = parseFloat(val);
            return isNaN(num) ? 0 : num;
        };

        const finalProduct: Product = {
            ...formData,
            price1: cleanNumber(formData.price1),
            price2: cleanNumber(formData.price2),
            price3: cleanNumber(formData.price3),
            cost: cleanNumber(formData.cost),
            stock: cleanNumber(formData.stock),
            minStock: cleanNumber(formData.minStock),
            wholesaleMinQty: cleanNumber(formData.wholesaleMinQty),
        };

        onEditProduct(finalProduct);
        setSaveStatus('saved');
    }, 1000); // Esperar 1 segundo después de dejar de escribir

    return () => clearTimeout(timer);
  }, [formData, editingProduct, isModalOpen]); // Se ejecuta cada vez que formData cambia


  const filteredProducts = useMemo(() => {
    return products.filter(p => 
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      p.barcode.includes(searchTerm)
    );
  }, [products, searchTerm]);

  const openModal = (product?: Product) => {
    setSaveStatus('idle');
    if (product) {
      setEditingProduct(product);
      setFormData({ ...product });
    } else {
      setEditingProduct(null);
      const defaultCategory = categories.find(c => c.id !== 'all')?.id || 'general';
      setFormData({ 
        ...initialFormState, 
        id: `PROD-${Date.now()}`,
        category: defaultCategory
      });
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingProduct(null);
    setSaveStatus('idle');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev: any) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Si estamos editando, el auto-guardado ya se encarga, solo cerramos
    if (editingProduct) {
        closeModal();
        return;
    }

    // Lógica para NUEVO producto (este sí requiere botón explícito)
    const cleanNumber = (val: any) => {
        const num = parseFloat(val);
        return isNaN(num) ? 0 : num;
    };

    const finalProduct: Product = {
        ...formData,
        price1: cleanNumber(formData.price1),
        price2: cleanNumber(formData.price2),
        price3: cleanNumber(formData.price3),
        cost: cleanNumber(formData.cost),
        stock: cleanNumber(formData.stock),
        minStock: cleanNumber(formData.minStock),
        wholesaleMinQty: cleanNumber(formData.wholesaleMinQty),
    };

    if (window.confirm('¿Crear nuevo producto?')) {
        onAddProduct(finalProduct);
        closeModal();
    }
  };

  return (
    <div className="p-6 h-full overflow-y-auto bg-gray-50">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventario</h1>
          <p className="text-gray-500">Gestión de productos y stock</p>
        </div>
        <button 
          onClick={() => openModal()}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200"
        >
          <Plus className="w-5 h-5 mr-2" />
          Nuevo Producto
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {/* Table Actions */}
        <div className="p-4 border-b border-gray-200 flex gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input 
              type="text" 
              placeholder="Buscar por nombre o código..." 
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button className="px-4 py-2 border border-gray-300 rounded-lg flex items-center text-gray-600 hover:bg-gray-50">
            <Filter className="w-5 h-5 mr-2" />
            Filtros
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 text-gray-600 font-medium text-sm">
              <tr>
                <th className="px-6 py-3">Producto</th>
                <th className="px-6 py-3">Categoría</th>
                <th className="px-6 py-3 text-right">Costo</th>
                <th className="px-6 py-3 text-right">Menudeo</th>
                <th className="px-6 py-3 text-right">Mayoreo</th>
                <th className="px-6 py-3 text-center">Stock</th>
                <th className="px-6 py-3 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredProducts.map((product) => (
                <tr key={product.id} className="hover:bg-gray-50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <img 
                        src={product.image} 
                        alt="" 
                        className="w-10 h-10 rounded-md object-cover mr-3 bg-gray-100" 
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://via.placeholder.com/200?text=No+Image';
                        }}
                      />
                      <div>
                        <div className="font-medium text-gray-900">{product.name}</div>
                        <div className="text-xs text-gray-500">{product.barcode}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    <span className="capitalize px-2 py-1 bg-gray-100 rounded text-gray-600 text-xs font-medium">
                      {product.category}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right text-sm text-gray-600">{currencySymbol}{product.cost.toFixed(2)}</td>
                  <td className="px-6 py-4 text-right text-sm font-medium text-gray-900">{currencySymbol}{product.price1.toFixed(2)}</td>
                  <td className="px-6 py-4 text-right text-sm text-blue-600 font-medium">
                    {currencySymbol}{product.price2.toFixed(2)}
                    {product.wholesaleMinQty > 0 && <span className="block text-[10px] text-gray-400">Min: {product.wholesaleMinQty}</span>}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium
                      ${product.stock <= product.minStock ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}
                    `}>
                      {product.stock} un.
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => openModal(product)}
                        className="p-1.5 hover:bg-blue-50 rounded text-gray-500 hover:text-blue-600 transition-colors"
                        title="Editar"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => onDeleteProduct(product.id)}
                        className="p-1.5 hover:bg-red-50 rounded text-gray-500 hover:text-red-600 transition-colors"
                        title="Eliminar"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredProducts.length === 0 && (
            <div className="p-8 text-center text-gray-500">
              No se encontraron productos.
            </div>
          )}
        </div>
      </div>

      {/* Modal CRUD */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <form onSubmit={handleManualSubmit}>
              <div className="p-6 border-b border-gray-200 flex justify-between items-center sticky top-0 bg-white z-10">
                <div className="flex items-center gap-3">
                    <h2 className="text-xl font-bold text-gray-800">
                    {editingProduct ? 'Editando Producto' : 'Nuevo Producto'}
                    </h2>
                    {/* Indicador de estado para Auto-Save */}
                    {editingProduct && (
                        <div className="flex items-center text-xs font-medium">
                            {saveStatus === 'saving' && (
                                <span className="text-blue-600 flex items-center bg-blue-50 px-2 py-1 rounded-full">
                                    <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                    Guardando...
                                </span>
                            )}
                            {saveStatus === 'saved' && (
                                <span className="text-green-600 flex items-center bg-green-50 px-2 py-1 rounded-full animate-pulse">
                                    <Check className="w-3 h-3 mr-1" />
                                    Guardado
                                </span>
                            )}
                        </div>
                    )}
                </div>
                <button type="button" onClick={closeModal} className="text-gray-400 hover:text-gray-600">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Basic Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nombre del Producto</label>
                    <input
                      required
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Código de Barras</label>
                    <input
                      required
                      type="text"
                      name="barcode"
                      value={formData.barcode}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Categoría</label>
                    <select
                      name="category"
                      value={formData.category}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none capitalize"
                    >
                      {categories.filter(c => c.id !== 'all').map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Stock */}
                <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg border border-gray-200">
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Stock Actual</label>
                      <input
                        required
                        type="number"
                        name="stock"
                        min="0"
                        step="any" 
                        value={formData.stock}
                        onChange={handleInputChange}
                        className="w-full px-2 py-1.5 border rounded focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Stock Mínimo</label>
                      <input
                        type="number"
                        name="minStock"
                        min="0"
                        step="any"
                        value={formData.minStock}
                        onChange={handleInputChange}
                        className="w-full px-2 py-1.5 border rounded focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                      />
                    </div>
                </div>

                {/* Prices */}
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
                  <h4 className="text-sm font-semibold text-blue-800 mb-3 flex items-center">
                    <DollarSign className="w-4 h-4 mr-2" /> Precios de Venta y Compra
                  </h4>
                  <div className="grid grid-cols-2 gap-4 mb-4 border-b border-blue-200 pb-4">
                    <div>
                      <label className="block text-xs font-medium text-blue-900 mb-1">Precio Compra (Costo)</label>
                      <div className="relative">
                         <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-500 text-xs">{currencySymbol}</span>
                         <input
                          type="number"
                          name="cost"
                          min="0"
                          step="0.01"
                          value={formData.cost}
                          onChange={handleInputChange}
                          className="w-full pl-6 pr-2 py-2 border border-blue-300 rounded focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium bg-white"
                        />
                      </div>
                    </div>
                     <div>
                      <label className="block text-xs font-medium text-blue-900 mb-1">Precio Venta (Menudeo)</label>
                      <div className="relative">
                         <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-500 text-xs">{currencySymbol}</span>
                         <input
                          required
                          type="number"
                          name="price1"
                          min="0"
                          step="0.01"
                          value={formData.price1}
                          onChange={handleInputChange}
                          className="w-full pl-6 pr-2 py-2 border border-blue-300 rounded focus:ring-2 focus:ring-blue-500 outline-none text-sm font-bold bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div className="col-span-2 md:col-span-1">
                      <label className="block text-xs font-medium text-blue-700 mb-1">Precio Mayoreo</label>
                      <input
                        type="number"
                        name="price2"
                        min="0"
                        step="0.01"
                        value={formData.price2}
                        onChange={handleInputChange}
                        className="w-full px-2 py-1.5 border border-blue-200 rounded focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                      />
                    </div>
                    <div className="col-span-2 md:col-span-1">
                       <label className="block text-xs font-medium text-blue-700 mb-1 flex items-center gap-1">
                         <Package className="w-3 h-3"/> Cantidad para Mayoreo
                       </label>
                       <input
                        type="number"
                        name="wholesaleMinQty"
                        min="0"
                        step="any"
                        placeholder="Ej: 3"
                        value={formData.wholesaleMinQty}
                        onChange={handleInputChange}
                        className="w-full px-2 py-1.5 border border-blue-200 rounded focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                        title="Cantidad mínima para aplicar precio mayoreo automáticamente"
                      />
                    </div>
                    <div className="col-span-2 md:col-span-1">
                      <label className="block text-xs font-medium text-blue-700 mb-1">Precio Especial</label>
                      <input
                        type="number"
                        name="price3"
                        min="0"
                        step="0.01"
                        value={formData.price3}
                        onChange={handleInputChange}
                        className="w-full px-2 py-1.5 border border-blue-200 rounded focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                      />
                    </div>
                  </div>
                </div>

                {/* Image URL */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">URL Imagen</label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <ImageIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <input
                        type="text"
                        name="image"
                        value={formData.image}
                        onChange={handleInputChange}
                        className="w-full pl-9 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                      />
                    </div>
                    <img 
                      src={formData.image} 
                      alt="Preview" 
                      className="w-10 h-10 rounded border bg-gray-100 object-cover" 
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://via.placeholder.com/200?text=No+Image';
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="p-6 border-t border-gray-200 bg-gray-50 flex justify-end gap-3 rounded-b-xl sticky bottom-0">
                {editingProduct ? (
                   <button
                    type="button"
                    onClick={closeModal}
                    className="px-6 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg font-medium transition-colors flex items-center shadow-md"
                  >
                    <Check className="w-4 h-4 mr-2" />
                    Listo (Cerrar)
                  </button>
                ) : (
                  <>
                    <button
                        type="button"
                        onClick={closeModal}
                        className="px-4 py-2 text-gray-600 hover:bg-gray-200 rounded-lg font-medium transition-colors"
                    >
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center shadow-lg shadow-blue-200"
                    >
                        <Save className="w-4 h-4 mr-2" />
                        Crear Producto
                    </button>
                  </>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;