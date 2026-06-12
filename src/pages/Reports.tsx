import { useState, useEffect } from 'react';
import { Plus, Download, FileText, FileSpreadsheet, Calendar, TrendingUp } from 'lucide-react';
import { reportApi } from '../lib/api';
import type { Report } from '../../shared/types';
import dayjs from 'dayjs';

export function Reports() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('');
  const [exportingId, setExportingId] = useState<number | null>(null);

  useEffect(() => {
    loadReports();
  }, [typeFilter]);

  const loadReports = async () => {
    try {
      setLoading(true);
      const res = await reportApi.list(typeFilter || undefined);
      if (res.success && res.data) {
        setReports(res.data);
      }
    } catch (err) {
      console.error('加载报告列表失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    try {
      const res = await reportApi.generate('daily');
      if (res.success) {
        await loadReports();
      }
    } catch (err) {
      console.error('生成报告失败:', err);
    }
  };

  const handleExportPdf = async (id: number) => {
    try {
      setExportingId(id);
      const blob = await reportApi.exportPdf(id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `report_${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('导出PDF失败:', err);
    } finally {
      setExportingId(null);
    }
  };

  const handleExportExcel = async (id: number) => {
    try {
      setExportingId(id);
      const blob = await reportApi.exportExcel(id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `report_${id}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('导出Excel失败:', err);
    } finally {
      setExportingId(null);
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'daily': return '日报';
      case 'weekly': return '周报';
      case 'monthly': return '月报';
      default: return type;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'daily': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
      case 'weekly': return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400';
      case 'monthly': return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="input max-w-xs"
        >
          <option value="">全部类型</option>
          <option value="daily">日报</option>
          <option value="weekly">周报</option>
          <option value="monthly">月报</option>
        </select>
        <button 
          onClick={handleGenerate}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          生成报告
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card animate-pulse">
              <div className="h-40" />
            </div>
          ))
        ) : reports.length === 0 ? (
          <div className="col-span-full card p-12 text-center">
            <FileText className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
            <p className="text-gray-500 dark:text-gray-400">暂无报告数据</p>
          </div>
        ) : (
          reports.map((report) => (
            <div key={report.id} className="card hover:shadow-lg transition-shadow">
              <div className="card-header flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900/30 rounded-xl flex items-center justify-center">
                    <FileText className="w-6 h-6 text-primary-600 dark:text-primary-400" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {getTypeLabel(report.type)}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      #{report.id}
                    </p>
                  </div>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${getTypeColor(report.type)}`}>
                  {getTypeLabel(report.type)}
                </span>
              </div>
              <div className="card-body space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">合规率</p>
                    <div className="flex items-baseline gap-1">
                      <TrendingUp className="w-4 h-4 text-green-500" />
                      <span className="text-2xl font-bold text-gray-900 dark:text-white">
                        {report.complianceRate}%
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">资产覆盖</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {report.compliantAssets}/{report.totalAssets}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-200 dark:border-dark-border">
                  <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mb-2">
                    <Calendar className="w-4 h-4" />
                    统计周期: {report.period}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                    <span>未修复项: </span>
                    <span className="text-red-500 font-medium">高危 {report.openTickets?.high || 0}</span>
                    <span className="text-amber-500 font-medium">中危 {report.openTickets?.medium || 0}</span>
                    <span className="text-green-500 font-medium">低危 {report.openTickets?.low || 0}</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-200 dark:border-dark-border flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">生成人</p>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {report.createdByName}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleExportPdf(report.id)}
                      disabled={exportingId === report.id}
                      className="p-2 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors disabled:opacity-50"
                      title="导出PDF"
                    >
                      {exportingId === report.id ? (
                        <div className="w-5 h-5 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Download className="w-5 h-5" />
                      )}
                    </button>
                    <button
                      onClick={() => handleExportExcel(report.id)}
                      disabled={exportingId === report.id}
                      className="p-2 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded-lg hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors disabled:opacity-50"
                      title="导出Excel"
                    >
                      {exportingId === report.id ? (
                        <div className="w-5 h-5 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <FileSpreadsheet className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="text-xs text-gray-400 dark:text-gray-500">
                  生成时间: {dayjs(report.createdAt).format('YYYY-MM-DD HH:mm')}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
