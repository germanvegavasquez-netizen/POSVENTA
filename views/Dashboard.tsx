import React from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line
} from 'recharts';
import { TrendingUp, DollarSign, Package, AlertCircle } from 'lucide-react';
import { StoreConfig } from '../types';

interface DashboardProps {
  config: StoreConfig;
}

const data = [
  { name: 'Lun', ventas: 4000, costo: 2400 },
  { name: 'Mar', ventas: 3000, costo: 1398 },
  { name: 'Mie', ventas: 2000, costo: 9800 },
  { name: 'Jue', ventas: 2780, costo: 3908 },
  { name: 'Vie', ventas: 1890, costo: 4800 },
  { name: 'Sab', ventas: 2390, costo: 3800 },
  { name: 'Dom', ventas: 3490, costo: 4300 },
];

const StatCard = ({ title, value, icon: Icon, color, subtext }: any) => (
  <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-start justify-between">
    <div>
      <p className="text-gray-500 text-sm font-medium mb-1">{title}</p>
      <h3 className="text-2xl font-bold text-gray-900">{value}</h3>
      {subtext && <p className={`text-xs mt-2 ${subtext.includes('+') ? 'text-green-600' : 'text-red-600'}`}>{subtext}</p>}
    </div>
    <div className={`p-3 rounded-lg ${color}`}>
      <Icon className="w-6 h-6 text-white" />
    </div>
  </div>
);

const Dashboard: React.FC<DashboardProps> = ({ config }) => {
  return (
    <div className="p-6 h-full overflow-y-auto bg-gray-50">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Resumen Financiero</h1>
        <p className="text-gray-500">Vista general del rendimiento de hoy</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard 
          title="Ventas Totales" 
          value={`${config.currencySymbol}12,450`} 
          icon={DollarSign} 
          color="bg-blue-500" 
          subtext="+15% vs ayer"
        />
        <StatCard 
          title="Ganancia Neta" 
          value={`${config.currencySymbol}4,200`} 
          icon={TrendingUp} 
          color="bg-emerald-500" 
          subtext="+8% margen"
        />
        <StatCard 
          title="Pedidos" 
          value="45" 
          icon={Package} 
          color="bg-purple-500"
          subtext="3 pendientes" 
        />
        <StatCard 
          title="Stock Bajo" 
          value="12" 
          icon={AlertCircle} 
          color="bg-amber-500"
          subtext="Requiere atención" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 min-w-0">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Ventas vs Costos (Semana)</h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  formatter={(value: number) => [`${config.currencySymbol}${value}`, '']}
                />
                <Bar dataKey="ventas" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Ventas" />
                <Bar dataKey="costo" fill="#cbd5e1" radius={[4, 4, 0, 0]} name="Costo" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 min-w-0">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Tendencia de Ingresos</h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  formatter={(value: number) => [`${config.currencySymbol}${value}`, 'Ingresos']}
                />
                <Line type="monotone" dataKey="ventas" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 8 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;