import React from 'react';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Package, 
  Settings, 
  LogOut,
  Store,
  FileBarChart,
  Users,
  LayoutGrid,
  Wallet
} from 'lucide-react';
import { User } from '../types';

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  currentUser: User | null;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, onTabChange, currentUser }) => {
  const menuItems = [
    { id: 'pos', label: 'Punto de Venta', icon: ShoppingCart },
    { id: 'cash_control', label: 'Caja', icon: Wallet },
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'inventory', label: 'Inventario', icon: Package },
    { id: 'categories', label: 'Categorías', icon: LayoutGrid },
    { id: 'customers', label: 'Clientes', icon: Users },
    { id: 'reports', label: 'Reportes', icon: FileBarChart },
    { id: 'users', label: 'Usuarios', icon: Users },
    { id: 'settings', label: 'Configuración', icon: Settings },
  ];

  // Filter items based on permissions if user is not ADMIN
  const filteredItems = currentUser?.role === 'ADMIN' 
    ? menuItems 
    : menuItems.filter(item => currentUser?.permissions.includes(item.id));

  return (
    <div className="w-20 lg:w-64 h-screen bg-slate-900 text-white flex flex-col transition-all duration-300 print:hidden shadow-2xl z-40">
      <div className="h-16 flex items-center justify-center lg:justify-start lg:px-6 border-b border-slate-700 bg-slate-950">
        <Store className="w-8 h-8 text-blue-400" />
        <span className="ml-3 font-bold text-xl hidden lg:block bg-gradient-to-r from-blue-400 to-purple-400 text-transparent bg-clip-text">NexusPOS</span>
      </div>

      <div className="px-4 py-4 hidden lg:block">
         <div className="bg-slate-800 rounded-lg p-3 flex items-center">
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center font-bold text-xs">
              {currentUser?.username.substring(0,2).toUpperCase()}
            </div>
            <div className="ml-3 overflow-hidden">
               <p className="text-sm font-medium truncate">{currentUser?.fullName}</p>
               <p className="text-xs text-slate-400 truncate capitalize">{currentUser?.role.toLowerCase()}</p>
            </div>
         </div>
      </div>

      <nav className="flex-1 py-4 space-y-1 overflow-y-auto scrollbar-hide px-2">
        {filteredItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center px-4 py-3 rounded-xl transition-all relative group
                ${isActive 
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50' 
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }
              `}
            >
              <Icon className={`w-5 h-5 min-w-[20px] transition-transform ${isActive ? 'scale-110' : 'group-hover:scale-110'}`} />
              <span className="ml-3 font-medium hidden lg:block text-sm">{item.label}</span>
              
              {isActive && <div className="absolute right-2 w-1.5 h-1.5 rounded-full bg-white hidden lg:block"></div>}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-700 bg-slate-950">
        <button 
          onClick={() => onTabChange('logout')}
          className="w-full flex items-center text-red-400 hover:bg-red-500/10 hover:text-red-300 px-4 py-3 rounded-xl transition-colors"
        >
          <LogOut className="w-5 h-5 min-w-[20px]" />
          <span className="ml-3 hidden lg:block font-medium text-sm">Cerrar Sesión</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;