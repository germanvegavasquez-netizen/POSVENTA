import React, { useState, useRef } from 'react';
import { StoreConfig } from '../types';
import { Save, Building2, Globe, Image as ImageIcon, Upload, CreditCard, Plus, Trash2 } from 'lucide-react';

interface SettingsProps {
  config: StoreConfig;
  onUpdateConfig: (newConfig: StoreConfig) => void;
}

const Settings: React.FC<SettingsProps> = ({ config, onUpdateConfig }) => {
  // Use 'any' specifically for formData to allow temporary invalid states (like "0.") while typing decimals
  const [formData, setFormData] = useState<any>(config);
  const [newPaymentMethod, setNewPaymentMethod] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    // Don't parseFloat immediately to allow typing decimals (e.g., "0.")
    setFormData((prev: any) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData((prev: any) => ({
          ...prev,
          logoUrl: reader.result as string
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddPaymentMethod = () => {
    if (newPaymentMethod.trim()) {
      setFormData((prev: any) => ({
        ...prev,
        paymentMethods: [...prev.paymentMethods, newPaymentMethod.trim()]
      }));
      setNewPaymentMethod('');
    }
  };

  const handleRemovePaymentMethod = (methodToRemove: string) => {
    setFormData((prev: any) => ({
      ...prev,
      paymentMethods: prev.paymentMethods.filter((m: string) => m !== methodToRemove)
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (window.confirm('¿Desea guardar la configuración de la tienda?')) {
      // Ensure numeric fields are parsed correctly on save
      const finalConfig: StoreConfig = {
        ...formData,
        taxRate: parseFloat(formData.taxRate) || 0
      };
      
      onUpdateConfig(finalConfig);
      alert('Configuración guardada correctamente');
    }
  };

  return (
    <div className="p-6 h-full overflow-y-auto bg-gray-50">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Configuración</h1>
        <p className="text-gray-500">Personaliza los datos de la tienda y moneda</p>
      </div>

      <div className="max-w-3xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* Logo Settings */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <div className="flex items-center gap-3 mb-4 border-b pb-2">
              <ImageIcon className="w-5 h-5 text-purple-600" />
              <h2 className="text-lg font-semibold">Logo de la Empresa</h2>
            </div>
            
            <div className="flex items-start gap-6">
              <div className="w-32 h-32 bg-gray-100 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden relative">
                {formData.logoUrl ? (
                  <img src={formData.logoUrl} alt="Logo" className="w-full h-full object-contain p-2" />
                ) : (
                  <div className="text-center text-gray-400">
                    <ImageIcon className="w-8 h-8 mx-auto mb-1" />
                    <span className="text-xs">Sin Logo</span>
                  </div>
                )}
              </div>
              
              <div className="flex-1">
                <p className="text-sm text-gray-600 mb-3">
                  Sube el logo de tu negocio. Este aparecerá en la cabecera de todos los tickets impresos y PDFs.
                  <br/>
                  <span className="text-xs text-gray-400">Formatos recomendados: PNG, JPG. Tamaño máx: 1MB.</span>
                </p>
                <input 
                  type="file" 
                  ref={fileInputRef}
                  onChange={handleLogoUpload}
                  accept="image/*"
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 flex items-center transition-colors"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Subir Imagen
                </button>
              </div>
            </div>
          </div>

          {/* Payment Methods */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <div className="flex items-center gap-3 mb-4 border-b pb-2">
              <CreditCard className="w-5 h-5 text-orange-600" />
              <h2 className="text-lg font-semibold">Métodos de Pago</h2>
            </div>
            
            <div className="space-y-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newPaymentMethod}
                  onChange={(e) => setNewPaymentMethod(e.target.value)}
                  placeholder="Ej. Yape, Plin, Vales..."
                  className="flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddPaymentMethod())}
                />
                <button
                  type="button"
                  onClick={handleAddPaymentMethod}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {formData.paymentMethods.map((method: string, idx: number) => (
                  <div key={idx} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <span className="font-medium text-gray-700">{method}</span>
                    <button
                      type="button"
                      onClick={() => handleRemovePaymentMethod(method)}
                      className="text-gray-400 hover:text-red-500 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                {formData.paymentMethods.length === 0 && (
                  <p className="text-sm text-gray-500 col-span-2 italic">No hay métodos de pago configurados.</p>
                )}
              </div>
            </div>
          </div>

          {/* Store Info */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <div className="flex items-center gap-3 mb-4 border-b pb-2">
              <Building2 className="w-5 h-5 text-blue-600" />
              <h2 className="text-lg font-semibold">Información del Negocio</h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre de la Tienda</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Dirección Completa</label>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
                <input
                  type="text"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>
          </div>

          {/* Regional Settings */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
             <div className="flex items-center gap-3 mb-4 border-b pb-2">
              <Globe className="w-5 h-5 text-green-600" />
              <h2 className="text-lg font-semibold">Moneda e Impuestos</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Código de Moneda</label>
                <input
                  type="text"
                  name="currencyCode"
                  value={formData.currencyCode}
                  onChange={handleChange}
                  placeholder="MXN, USD, EUR"
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none uppercase"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Símbolo</label>
                <input
                  type="text"
                  name="currencySymbol"
                  value={formData.currencySymbol}
                  onChange={handleChange}
                  placeholder="$, €, £"
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tasa de Impuesto (Decimal)</label>
                <input
                  type="number"
                  step="0.01"
                  name="taxRate"
                  value={formData.taxRate}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <p className="text-xs text-gray-500 mt-1">Ej: 0.16 para 16%</p>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="flex items-center bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 font-medium transition-colors shadow-lg"
            >
              <Save className="w-5 h-5 mr-2" />
              Guardar Cambios
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};

export default Settings;