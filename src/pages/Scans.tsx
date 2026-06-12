import { useState, useEffect } from 'react';
import { Plus, Play, FileText, Search, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { scanApi } from '../lib/api';
import type { ScanTask } from '../../shared/types';
import dayjs from 'dayjs';

export function Scans() {
  const [scans, setScans] = useState<ScanTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [runningId, setRunningId] = useState<number | null>(null);

  useEffect(() => {
    loadScans();
  }, []);

  const loadScans = async () => {
    try {
      setLoading(true);
      const res = await scanApi.list();
      if (res.success && res.data) {
        setScans(res.data);
      }
    } catch (err) {
      console.error('加载扫描任务失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRunScan = async (id: number) => {
    try {
      setRunningId(id);
      const res = await scanApi.run(id);
      if (res.success) {
        await loadScans();
      }
    } catch (err) {
      console.error('执行扫描失败:', err);
    } finally {
      setRunningId(null);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'running': return <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />;
      case 'failed': return <AlertCircle className="w-5 h-5 text-red-500" />;
      default: return <Search className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed': return '已完成';
      case 'running': return '进行中';
      case 'failed': return '失败';
      default: return '待执行';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex-1 max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="搜索扫描任务..."
              className="input pl-10"
            />
          </div>
        </div>
        <button className="btn-primary flex items-center gap-2">
          <Plus className="w-5 h-5" />
          新建扫描
        </button>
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
                  <th className="table-header">任务名称</th>
                  <th className="table-header">类型</th>
                  <th className="table-header">状态</th>
                  <th className="table-header">扫描结果</th>
                  <th className="table-header">开始时间</th>
                  <th className="table-header">完成时间</th>
                  <th className="table-header text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-dark-border">
                {scans.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="table-cell text-center text-gray-500 dark:text-gray-400 py-12">
                      暂无扫描任务
                    </td>
                  </tr>
                ) : (
                  scans.map((scan) => (
                    <tr key={scan.id} className="table-row">
                      <td className="table-cell">
                        <div className="flex items-center gap-3">
                          {getStatusIcon(scan.status)}
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">{scan.name}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">#{scan.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="table-cell">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          scan.type === 'scheduled' 
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' 
                            : 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400'
                        }`}>
                          {scan.type === 'scheduled' ? '定时扫描' : '手动扫描'}
                        </span>
                      </td>
                      <td className="table-cell">
                        <span className={`text-sm font-medium ${
                          scan.status === 'completed' ? 'text-green-600 dark:text-green-400' :
                          scan.status === 'running' ? 'text-blue-600 dark:text-blue-400' :
                          scan.status === 'failed' ? 'text-red-600 dark:text-red-400' :
                          'text-gray-600 dark:text-gray-400'
                        }`}>
                          {getStatusText(scan.status)}
                        </span>
                      </td>
                      <td className="table-cell">
                        {scan.resultCount ? (
                          <div className="flex items-center gap-3 text-xs">
                            <span className="text-green-600 dark:text-green-400">
                              合规: {scan.resultCount.compliant}
                            </span>
                            <span className="text-red-600 dark:text-red-400">
                              高危: {scan.resultCount.high}
                            </span>
                            <span className="text-amber-600 dark:text-amber-400">
                              中危: {scan.resultCount.medium}
                            </span>
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="table-cell text-sm text-gray-600 dark:text-gray-400">
                        {scan.startedAt ? dayjs(scan.startedAt).format('YYYY-MM-DD HH:mm') : '-'}
                      </td>
                      <td className="table-cell text-sm text-gray-600 dark:text-gray-400">
                        {scan.completedAt ? dayjs(scan.completedAt).format('YYYY-MM-DD HH:mm') : '-'}
                      </td>
                      <td className="table-cell text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleRunScan(scan.id)}
                            disabled={scan.status === 'running' || runningId === scan.id}
                            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400 rounded-lg hover:bg-primary-200 dark:hover:bg-primary-900/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {runningId === scan.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Play className="w-4 h-4" />
                            )}
                            {runningId === scan.id ? '执行中' : '执行'}
                          </button>
                          <button className="flex items-center gap-1 px-3 py-1.5 text-sm bg-gray-100 text-gray-700 dark:bg-dark-border dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-dark-border/80 transition-colors">
                            <FileText className="w-4 h-4" />
                            查看
                          </button>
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
