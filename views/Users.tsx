import React, { useState } from 'react';
import { User, UserRole } from '../types';
import { Search, Plus, Trash2, Edit, Shield, Check } from 'lucide-react';

interface UsersProps {
  users: User[];
  onAddUser: (user: User) => void;
  onEditUser: (user: User) => void;
  onDeleteUser: (id: string) => void;
}

const AVAILABLE_PERMISSIONS = [
  { id: 'pos', label: 'Punto de Venta' },
  { id: 'cash_control', label: 'Control de Caja' },
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'inventory', label: 'Inventario' },
  { id: 'categories', label: 'Categorías' },
  { id: 'customers', label: 'Clientes' },
  { id: 'reports', label: 'Reportes' },
  { id: 'settings', label: 'Configuración' },
  { id: 'users', label: 'Gestión Usuarios' },
];

const Users: React.FC<UsersProps> = ({ users, onAddUser, onEditUser, onDeleteUser }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  
  const initialForm: User = {
    id: '',
    username: '',
    password: '',
    fullName: '',
    role: 'CASHIER',
    permissions: ['pos'],
    isActive: true
  };
  const [formData, setFormData] = useState<User>(initialForm);

  const openModal = (user?: User) => {
    if (user) {
      setEditingUser(user);
      setFormData(user);
    } else {
      setEditingUser(null);
      setFormData({ ...initialForm, id: Math.random().toString(36).substr(2, 9) });
    }
    setIsModalOpen(true);
  };

  const handlePermissionToggle = (permId: string) => {
    setFormData(prev => {
      const perms = prev.permissions.includes(permId)
        ? prev.permissions.filter(p => p !== permId)
        : [...prev.permissions, permId];
      return { ...prev, permissions: perms };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (window.confirm('¿Desea guardar los datos del usuario?')) {
      if (editingUser) {
        onEditUser(formData);
      } else {
        onAddUser(formData);
      }
      setIsModalOpen(false);
    }
  };

  return (
    <div className="p-6 h-full overflow-y-auto bg-gray-50">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Usuarios y Permisos</h1>
          <p className="text-gray-500">Gestiona el acceso al sistema</p>
        </div>
        <button 
          onClick={() => openModal()}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center hover:bg-blue-700 shadow-lg shadow-blue-200 transition-colors"
        >
          <Plus className="w-5 h-5 mr-2" />
          Nuevo Usuario
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {users.map(user => (
          <div key={user.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 relative overflow-hidden group">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg">
                  {user.username.charAt(0).toUpperCase()}
                </div>
                <div className="ml-3">
                  <h3 className="font-bold text-gray-900">{user.fullName}</h3>
                  <div className="flex items-center text-sm text-gray-500">
                    <Shield className="w-3 h-3 mr-1" />
                    <span className="capitalize">{user.role.toLowerCase()}</span>
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                 <button onClick={() => openModal(user)} className="p-2 text-gray-400 hover:text-blue-600 bg-gray-50 hover:bg-blue-50 rounded-lg transition-colors">
                    <Edit className="w-4 h-4" />
                 </button>
                 {user.username !== 'admin' && (
                   <button onClick={() => onDeleteUser(user.id)} className="p-2 text-gray-400 hover:text-red-600 bg-gray-50 hover:bg-red-50 rounded-lg transition-colors">
                      <Trash2 className="w-4 h-4" />
                   </button>
                 )}
              </div>
            </div>
            
            <div className="mt-4 pt-4 border-t border-gray-100">
               <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wider">Permisos Acceso</p>
               <div className="flex flex-wrap gap-2">
                  {user.role === 'ADMIN' ? (
                    <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded text-xs font-medium">Acceso Total</span>
                  ) : (
                    user.permissions.slice(0, 5).map(p => (
                      <span key={p} className="bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs capitalize">
                        {p.replace('_', ' ')}
                      </span>
                    ))
                  )}
                  {user.role !== 'ADMIN' && user.permissions.length > 5 && (
                     <span className="bg-gray-100 text-gray-400 px-2 py-1 rounded text-xs">+{user.permissions.length - 5}</span>
                  )}
               </div>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <form onSubmit={handleSubmit}>
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-bold text-gray-800">
                  {editingUser ? 'Editar Usuario' : 'Nuevo Usuario'}
                </h2>
              </div>
              
              <div className="p-6 space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nombre Completo</label>
                    <input
                      required
                      type="text"
                      value={formData.fullName}
                      onChange={e => setFormData({...formData, fullName: e.target.value})}
                      className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Rol</label>
                    <select
                      value={formData.role}
                      onChange={e => setFormData({...formData, role: e.target.value as UserRole})}
                      className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    >
                      <option value="CASHIER">Cajero</option>
                      <option value="INVENTORY">Inventario</option>
                      <option value="ADMIN">Administrador</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Usuario</label>
                    <input
                      required
                      type="text"
                      value={formData.username}
                      onChange={e => setFormData({...formData, username: e.target.value})}
                      className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                      disabled={!!editingUser}
                    />
                  </div>
                   <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Contraseña</label>
                    <input
                      type="password"
                      value={formData.password}
                      onChange={e => setFormData({...formData, password: e.target.value})}
                      className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                      placeholder={editingUser ? 'Dejar vacío para no cambiar' : ''}
                      required={!editingUser}
                    />
                  </div>
                </div>

                {formData.role !== 'ADMIN' && (
                  <div>
                    <h4 className="text-sm font-bold text-gray-900 mb-3">Permisos de Módulo</h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                       {AVAILABLE_PERMISSIONS.map(perm => (
                         <label key={perm.id} className={`flex items-center p-3 rounded-lg border cursor-pointer transition-all ${formData.permissions.includes(perm.id) ? 'bg-blue-50 border-blue-200' : 'bg-gray-50 border-gray-200'}`}>
                            <div className={`w-5 h-5 rounded border flex items-center justify-center mr-3 ${formData.permissions.includes(perm.id) ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-gray-300'}`}>
                               {formData.permissions.includes(perm.id) && <Check className="w-3 h-3" />}
                            </div>
                            <input 
                              type="checkbox" 
                              className="hidden"
                              checked={formData.permissions.includes(perm.id)}
                              onChange={() => handlePermissionToggle(perm.id)}
                            />
                            <span className="text-sm text-gray-700">{perm.label}</span>
                         </label>
                       ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="p-6 border-t border-gray-200 bg-gray-50 flex justify-end gap-3 rounded-b-xl">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-200 rounded-lg font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
                >
                  Guardar Usuario
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Users;