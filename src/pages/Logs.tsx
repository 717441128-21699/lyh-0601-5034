import { useState, useEffect } from 'react';
import { Search, Filter, User, Calendar, Globe, FileText } from 'lucide-react';
import { logApi } from '../lib/api';
import type { OperationLog } from '../../shared/types';
import dayjs from 'dayjs';

export function Logs() {
  const [logs, setLogs] = useState<OperationLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [resourceTypeFilter, setResourceTypeFilter] = useState('');

  useEffect(() => {
    loadLogs();
  }, [actionFilter, resourceTypeFilter]);

  const loadLogs = async () => {
    try {
      setLoading(true);
      const res = await logApi.list({
        action: actionFilter || undefined,
        resourceType: resourceTypeFilter || undefined,
      });
      if (res.success && res.data) {
        setLogs(res.data);
      }
    } catch (err) {
      console.error('加载操作日志失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = logs.filter(log => 
    !search || 
    log.action.toLowerCase().includes(search.toLowerCase()) ||
    log.details?.toLowerCase().includes(search.toLowerCase()) ||
    log.userName?.toLowerCase().includes(search.toLowerCase())
  );

  const getResourceTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      asset: '资产',
      ticket: '工单',
      benchmark: '基准',
      scan_task: '扫描任务',
      report: '报告',
      user: '用户',
      system: '系统',
    };
    return labels[type] || type;
  };

  const getResourceTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      asset: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
      ticket: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
      benchmark: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
      scan_task: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
      report: 'bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-400',
      user: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
      system: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
    };
    return colors[type] || 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
  };

  const actionTypes = Array.from(new Set(logs.map(l => l.action)));
  const resourceTypes = Array.from(new Set(logs.map(l => l.resourceType)));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="搜索操作内容..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-10"
          />
        </div>
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="input max-w-xs"
        >
          <option value="">全部操作</option>
          {actionTypes.map(action => (
            <option key={action} value={action}>{action}</option>
          ))}
        </select>
        <select
          value={resourceTypeFilter}
          onChange={(e) => setResourceTypeFilter(e.target.value)}
          className="input max-w-xs"
        >
          <option value="">全部资源</option>
          {resourceTypes.map(type => (
            <option key={type} value={type}>{getResourceTypeLabel(type)}</option>
          ))}
        </select>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-96">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-dark-bg">
                <tr>
                  <th className="table-header">操作时间</th>
                  <th className="table-header">操作人</th>
                  <th className="table-header">操作类型</th>
                  <th className="table-header">资源类型</th>
                  <th className="table-header">资源ID</th>
                  <th className="table-header">操作详情</th>
                  <th className="table-header">IP地址</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-dark-border">
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="table-cell text-center text-gray-500 dark:text-gray-400 py-12">
                      暂无操作日志
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log) => (
                    <tr key={log.id} className="table-row">
                      <td className="table-cell">
                        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                          <Calendar className="w-4 h-4" />
                          {dayjs(log.createdAt).format('YYYY-MM-DD HH:mm:ss')}
                        </div>
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center">
                            <User className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                          </div>
                          <span className="text-sm font-medium text-gray-900 dark:text-white">
                            {log.userName}
                          </span>
                        </div>
                      </td>
                      <td className="table-cell">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800 dark:bg-primary-900/30 dark:text-primary-400">
                          {log.action}
                        </span>
                      </td>
                      <td className="table-cell">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getResourceTypeColor(log.resourceType)}`}>
                          {getResourceTypeLabel(log.resourceType)}
                        </span>
                      </td>
                      <td className="table-cell text-sm text-gray-700 dark:text-gray-300">
                        {log.resourceId || '-'}
                      </td>
                      <td className="table-cell">
                        <div className="max-w-xs truncate text-sm text-gray-600 dark:text-gray-400">
                          {log.details || '-'}
                        </div>
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
                          <Globe className="w-4 h-4" />
                          {log.ip || '-'}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
