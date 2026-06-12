import { NavLink, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Server, 
  Scan, 
  Ticket, 
  FileCheck, 
  FileBarChart, 
  History, 
  Settings,
  ShieldAlert
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';

const menuItems = [
  { path: '/dashboard', label: '仪表盘', icon: LayoutDashboard, roles: ['admin', 'engineer', 'manager', 'auditor'] },
  { path: '/assets', label: '资产管理', icon: Server, roles: ['admin', 'engineer', 'manager'] },
  { path: '/scans', label: '扫描任务', icon: Scan, roles: ['admin', 'engineer'] },
  { path: '/tickets', label: '工单中心', icon: Ticket, roles: ['admin', 'engineer', 'manager', 'auditor'] },
  { path: '/benchmarks', label: '基准管理', icon: FileCheck, roles: ['admin', 'engineer'] },
  { path: '/reports', label: '报告中心', icon: FileBarChart, roles: ['admin', 'manager', 'auditor'] },
  { path: '/logs', label: '操作日志', icon: History, roles: ['admin', 'auditor'] },
  { path: '/settings', label: '系统设置', icon: Settings, roles: ['admin'] },
];

export function Sidebar() {
  const location = useLocation();
  const { user } = useAuthStore();

  const filteredMenuItems = menuItems.filter(item => 
    user && item.roles.includes(user.role)
  );

  return (
    <div className="w-64 bg-sidebar-bg min-h-screen flex flex-col">
      <div className="p-6 border-b border-dark-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center">
            <ShieldAlert className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-white font-bold text-lg">安全合规系统</h1>
            <p className="text-sidebar-text text-xs">Security Compliance</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {filteredMenuItems.map((item) => {
          const isActive = location.pathname === item.path || 
            location.pathname.startsWith(item.path + '/');
          const Icon = item.icon;
          
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={`sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
            >
              <Icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {user && (
        <div className="p-4 border-t border-dark-border">
          <div className="flex items-center gap-3 px-4 py-3">
            <div className="w-10 h-10 bg-primary-700 rounded-full flex items-center justify-center">
              <span className="text-white font-semibold">
                {user.name.charAt(0)}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white font-medium truncate">{user.name}</p>
              <p className="text-sidebar-text text-xs truncate">
                {user.role === 'admin' ? '系统管理员' :
                 user.role === 'engineer' ? '安全工程师' :
                 user.role === 'manager' ? '部门主管' : '审计员'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
