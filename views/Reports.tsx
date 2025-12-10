import React, { useState } from 'react';
import { Sale, StockMovement, StoreConfig } from '../types';
import { FileText, ArrowUpRight, ArrowDownLeft, Search, Filter, Calendar, RotateCcw, Printer } from 'lucide-react';

interface ReportsProps {
  config: StoreConfig;
  sales: Sale[];
  movements: StockMovement[];
  onRefundSale: (saleId: string) => void;
  onViewTicket: (sale: Sale) => void;
}

const Reports: React.FC<ReportsProps> = ({ config, sales, movements, onRefundSale, onViewTicket }) => {
  const [activeTab, setActiveTab] = useState<'sales' | 'movements'>('sales');

  return (
    <div className="p-6 h-full overflow-y-auto bg-gray-50">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reportes</h1>
          <p className="text-gray-500">Historial de operaciones y movimientos</p>
        </div>
        <div className="flex bg-white rounded-lg p-1 border border-gray-200">
          <button
            onClick={() => setActiveTab('sales')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'sales' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            Ventas
          </button>
          <button
            onClick={() => setActiveTab('movements')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'movements' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            Entradas y Salidas
          </button>
        </div>
      </div>

      {activeTab === 'sales' ? (
        <SalesTable config={config} sales={sales} onRefundSale={onRefundSale} onViewTicket={onViewTicket} />
      ) : (
        <MovementsTable movements={movements} />
      )}
    </div>
  );
};

const SalesTable = ({ 
  config, 
  sales, 
  onRefundSale, 
  onViewTicket 
}: { 
  config: StoreConfig, 
  sales: Sale[], 
  onRefundSale: (id: string) => void,
  onViewTicket: (sale: Sale) => void 
}) => {
  const handleRefund = (sale: Sale) => {
    if (confirm(`¿Confirmas la devolución de la venta ${sale.id}? Esto regresará los productos al stock.`)) {
      onRefundSale(sale.id);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="p-4 border-b flex gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input 
            type="text" 
            placeholder="Buscar folio..." 
            className="w-full pl-9 pr-4 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
        <button className="flex items-center px-3 py-2 border rounded-lg text-sm text-gray-600 hover:bg-gray-50">
          <Calendar className="w-4 h-4 mr-2" />
          Fecha
        </button>
      </div>
      <table className="w-full text-left text-sm">
        <thead className="bg-gray-50 text-gray-600 font-medium">
          <tr>
            <th className="px-6 py-3">Folio</th>
            <th className="px-6 py-3">Fecha</th>
            <th className="px-6 py-3">Método</th>
            <th className="px-6 py-3">Estado</th>
            <th className="px-6 py-3 text-right">Total</th>
            <th className="px-6 py-3 text-center">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {sales.slice().reverse().map((sale) => (
            <tr key={sale.id} className={`hover:bg-gray-50 ${sale.status === 'REFUNDED' ? 'bg-red-50 hover:bg-red-100' : ''}`}>
              <td className="px-6 py-4 font-medium text-gray-900">{sale.id}</td>
              <td className="px-6 py-4 text-gray-600">{sale.date}</td>
              <td className="px-6 py-4">
                <span className="px-2 py-1 bg-gray-100 rounded text-xs text-gray-600 border border-gray-200">
                  {sale.paymentMethod}
                </span>
              </td>
              <td className="px-6 py-4">
                 {sale.status === 'REFUNDED' ? (
                   <span className="text-red-600 font-bold text-xs uppercase">Devolución</span>
                 ) : (
                   <span className="text-green-600 font-bold text-xs uppercase">Completado</span>
                 )}
              </td>
              <td className={`px-6 py-4 text-right font-bold ${sale.status === 'REFUNDED' ? 'text-red-600 line-through' : 'text-gray-900'}`}>
                {config.currencySymbol}{sale.total.toFixed(2)}
              </td>
              <td className="px-6 py-4 text-center">
                 <div className="flex justify-center gap-2">
                    <button 
                      onClick={() => onViewTicket(sale)}
                      className="text-blue-600 hover:text-blue-800 font-medium text-xs flex items-center bg-blue-50 px-2 py-1 rounded hover:bg-blue-100 transition-colors"
                      title="Ver y Reimprimir Ticket"
                    >
                      <Printer className="w-3 h-3 mr-1" />
                      Ver Ticket
                    </button>
                    {sale.status !== 'REFUNDED' && (
                       <button 
                         onClick={() => handleRefund(sale)}
                         className="text-red-500 hover:text-red-700 bg-red-50 px-2 py-1 rounded hover:bg-red-100 transition-colors" 
                         title="Devolución"
                       >
                          <RotateCcw className="w-4 h-4" />
                       </button>
                    )}
                 </div>
              </td>
            </tr>
          ))}
          {sales.length === 0 && (
            <tr>
              <td colSpan={6} className="text-center py-8 text-gray-500">No hay ventas registradas.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

const MovementsTable = ({ movements }: { movements: StockMovement[] }) => (
  <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
     <div className="p-4 border-b flex gap-4">
      <div className="relative flex-1 max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
        <input 
          type="text" 
          placeholder="Buscar producto..." 
          className="w-full pl-9 pr-4 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
        />
      </div>
      <button className="flex items-center px-3 py-2 border rounded-lg text-sm text-gray-600 hover:bg-gray-50">
        <Filter className="w-4 h-4 mr-2" />
        Tipo
      </button>
    </div>
    <table className="w-full text-left text-sm">
      <thead className="bg-gray-50 text-gray-600 font-medium">
        <tr>
          <th className="px-6 py-3">Fecha</th>
          <th className="px-6 py-3">Producto</th>
          <th className="px-6 py-3">Tipo</th>
          <th className="px-6 py-3">Cantidad</th>
          <th className="px-6 py-3">Motivo</th>
          <th className="px-6 py-3">Usuario</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-100">
        {movements.map((mov) => (
          <tr key={mov.id} className="hover:bg-gray-50">
            <td className="px-6 py-4 text-gray-600">{mov.date}</td>
            <td className="px-6 py-4 font-medium text-gray-900">{mov.productName}</td>
            <td className="px-6 py-4">
              <span className={`flex items-center w-fit px-2 py-1 rounded text-xs font-medium border
                ${mov.type === 'ENTRY' || mov.type === 'REFUND' ? 'bg-green-50 text-green-700 border-green-200' : ''}
                ${mov.type === 'EXIT' || mov.type === 'SALE' ? 'bg-red-50 text-red-700 border-red-200' : ''}
                ${mov.type === 'ADJUSTMENT' ? 'bg-orange-50 text-orange-700 border-orange-200' : ''}
              `}>
                {(mov.type === 'ENTRY' || mov.type === 'REFUND') && <ArrowDownLeft className="w-3 h-3 mr-1" />}
                {(mov.type === 'EXIT' || mov.type === 'SALE') && <ArrowUpRight className="w-3 h-3 mr-1" />}
                {mov.type === 'ADJUSTMENT' && <FileText className="w-3 h-3 mr-1" />}
                {mov.type === 'ENTRY' ? 'Entrada' : mov.type === 'SALE' ? 'Venta' : mov.type === 'REFUND' ? 'Devolución' : mov.type === 'EXIT' ? 'Salida' : 'Ajuste'}
              </span>
            </td>
            <td className="px-6 py-4 font-medium">
              {(mov.type === 'ENTRY' || mov.type === 'REFUND') ? `+${Math.abs(mov.quantity)}` : `-${Math.abs(mov.quantity)}`}
            </td>
            <td className="px-6 py-4 text-gray-500">{mov.reason}</td>
            <td className="px-6 py-4 text-gray-500">{mov.user}</td>
          </tr>
        ))}
         {movements.length === 0 && (
            <tr>
              <td colSpan={6} className="text-center py-8 text-gray-500">No hay movimientos registrados.</td>
            </tr>
          )}
      </tbody>
    </table>
  </div>
);

export default Reports;