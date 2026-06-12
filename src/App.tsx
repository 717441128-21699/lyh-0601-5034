import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { useAuthStore } from './store/authStore';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Assets } from './pages/Assets';
import { Scans } from './pages/Scans';
import { Tickets } from './pages/Tickets';
import { Benchmarks } from './pages/Benchmarks';
import { Reports } from './pages/Reports';
import { Logs } from './pages/Logs';
import { Settings } from './pages/Settings';
import { Loader2 } from 'lucide-react';

function App() {
  const { checkAuth, isLoading, isAuthenticated } = useAuthStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-dark-bg">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-10 h-10 text-primary-600 animate-spin" />
          <p className="text-gray-600 dark:text-gray-400">加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        
        <Route element={<ProtectedRoute />}>
          <Route element={<Layout title="仪表盘" />}>
            <Route path="/dashboard" element={<Dashboard />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['admin', 'engineer', 'manager']} />}>
          <Route element={<Layout title="资产管理" />}>
            <Route path="/assets" element={<Assets />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['admin', 'engineer']} />}>
          <Route element={<Layout title="扫描任务" />}>
            <Route path="/scans" element={<Scans />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['admin', 'engineer', 'manager', 'auditor']} />}>
          <Route element={<Layout title="工单中心" />}>
            <Route path="/tickets" element={<Tickets />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['admin', 'engineer']} />}>
          <Route element={<Layout title="基准管理" />}>
            <Route path="/benchmarks" element={<Benchmarks />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['admin', 'manager', 'auditor']} />}>
          <Route element={<Layout title="报告中心" />}>
            <Route path="/reports" element={<Reports />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['admin', 'auditor']} />}>
          <Route element={<Layout title="操作日志" />}>
            <Route path="/logs" element={<Logs />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route element={<Layout title="系统设置" />}>
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
