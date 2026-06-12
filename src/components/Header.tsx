import { Bell, LogOut, Moon, Sun } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useNavigate } from 'react-router-dom';

interface HeaderProps {
  title: string;
}

export function Header({ title }: HeaderProps) {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="h-16 bg-white border-b border-gray-200 dark:bg-dark-card dark:border-dark-border flex items-center justify-between px-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 dark:text-dark-text">{title}</h2>
      </div>

      <div className="flex items-center gap-4">
        <button className="relative p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-border transition-colors">
          <Bell className="w-5 h-5 text-gray-600 dark:text-dark-textMuted" />
          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse" />
        </button>

        <button 
          onClick={handleLogout}
          className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-border transition-colors"
        >
          <LogOut className="w-5 h-5 text-gray-600 dark:text-dark-textMuted" />
          <span className="text-sm text-gray-600 dark:text-dark-textMuted hidden sm:inline">退出</span>
        </button>

        {user && (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-primary-600 rounded-full flex items-center justify-center">
              <span className="text-white font-semibold text-sm">
                {user.name.charAt(0)}
              </span>
            </div>
            <div className="hidden sm:block">
              <p className="text-sm font-medium text-gray-900 dark:text-dark-text">{user.name}</p>
              <p className="text-xs text-gray-500 dark:text-dark-textMuted">
                {user.role === 'admin' ? '系统管理员' :
                 user.role === 'engineer' ? '安全工程师' :
                 user.role === 'manager' ? '部门主管' : '审计员'}
              </p>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
