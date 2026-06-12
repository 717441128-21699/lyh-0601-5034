import { useState, useEffect } from 'react';
import { Plus, Upload, Search, FileUp } from 'lucide-react';
import { benchmarkApi } from '../lib/api';
import type { Benchmark } from '../../shared/types';
import { SeverityBadge } from '../components/Badges';
import dayjs from 'dayjs';

export function Benchmarks() {
  const [benchmarks, setBenchmarks] = useState<Benchmark[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    imported: number;
    updated: number;
    errors: string[];
    affectedAssets: number[];
  } | null>(null);

  useEffect(() => {
    loadBenchmarks();
  }, [search, categoryFilter, severityFilter]);

  const loadBenchmarks = async () => {
    try {
      setLoading(true);
      const res = await benchmarkApi.list({
        search: search || undefined,
        category: categoryFilter || undefined,
        severity: severityFilter || undefined,
      });
      if (res.success && res.data) {
        setBenchmarks(res.data);
      }
    } catch (err) {
      console.error('加载基准列表失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setImporting(true);
      setImportResult(null);
      const res = await benchmarkApi.importCsv(file);
      if (res.success && res.data) {
        setImportResult(res.data);
        await loadBenchmarks();
      }
    } catch (err) {
      console.error('导入基准失败:', err);
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  const categories = Array.from(new Set(benchmarks.map(b => b.category)));

  return (
    <div className="space-y-6">
      {importResult && (
        <div className="card p-4 bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800">
          <div className="flex items-start justify-between">
            <div>
              <h4 className="font-medium text-green-800 dark:text-green-300">导入完成</h4>
              <p className="text-sm text-green-600 dark:text-green-400 mt-1">
                新增 {importResult.imported} 条，更新 {importResult.updated} 条
                {importResult.affectedAssets.length > 0 && `，影响 ${importResult.affectedAssets.length} 个资产`}
              </p>
              {importResult.errors.length > 0 && (
                <div className="mt-2 text-sm text-red-600 dark:text-red-400">
                  错误: {importResult.errors.join(', ')}
                </div>
              )}
            </div>
            <button
              onClick={() => setImportResult(null)}
              className="text-green-600 dark:text-green-400 hover:text-green-800"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-col sm:flex-row gap-4 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="搜索基准编码、名称..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-10"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="input max-w-xs"
          >
            <option value="">全部分类</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="input max-w-xs"
          >
            <option value="">全部级别</option>
            <option value="high">高危</option>
            <option value="medium">中危</option>
            <option value="low">低危</option>
          </select>
        </div>
        <div className="flex gap-3">
          <label className="btn-secondary flex items-center gap-2 cursor-pointer">
            <input
              type="file"
              accept=".csv"
              onChange={handleFileUpload}
              disabled={importing}
              className="hidden"
            />
            <Upload className="w-5 h-5" />
            {importing ? '导入中...' : '导入CSV'}
          </label>
          <button className="btn-primary flex items-center gap-2">
            <Plus className="w-5 h-5" />
            新增基准
          </button>
        </div>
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
                  <th className="table-header">编码</th>
                  <th className="table-header">分类</th>
                  <th className="table-header">名称</th>
                  <th className="table-header">描述</th>
                  <th className="table-header">期望值</th>
                  <th className="table-header">严重程度</th>
                  <th className="table-header">版本</th>
                  <th className="table-header">更新时间</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-dark-border">
                {benchmarks.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="table-cell text-center text-gray-500 dark:text-gray-400 py-12">
                      暂无基准数据
                    </td>
                  </tr>
                ) : (
                  benchmarks.map((benchmark) => (
                    <tr key={benchmark.id} className="table-row">
                      <td className="table-cell">
                        <code className="text-sm font-mono text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/20 px-2 py-1 rounded">
                          {benchmark.code}
                        </code>
                      </td>
                      <td className="table-cell text-sm text-gray-700 dark:text-gray-300">
                        {benchmark.category}
                      </td>
                      <td className="table-cell font-medium text-gray-900 dark:text-white">
                        {benchmark.name}
                      </td>
                      <td className="table-cell text-sm text-gray-600 dark:text-gray-400 max-w-xs truncate">
                        {benchmark.description}
                      </td>
                      <td className="table-cell">
                        <code className="text-sm font-mono text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-dark-border px-2 py-1 rounded">
                          {benchmark.expectedValue}
                        </code>
                      </td>
                      <td className="table-cell">
                        <SeverityBadge severity={benchmark.severity} />
                      </td>
                      <td className="table-cell text-sm text-gray-600 dark:text-gray-400">
                        {benchmark.version}
                      </td>
                      <td className="table-cell text-sm text-gray-500 dark:text-gray-400">
                        {dayjs(benchmark.updatedAt).format('YYYY-MM-DD')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card p-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center flex-shrink-0">
            <FileUp className="w-6 h-6 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="flex-1">
            <h4 className="font-medium text-gray-900 dark:text-white mb-2">CSV导入说明</h4>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
              CSV文件需包含以下列: <code className="bg-gray-100 dark:bg-dark-border px-1 rounded">code, category, name, description, expected_value, severity, version</code>
            </p>
            <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1">
              <p>• severity 可选值: high, medium, low</p>
              <p>• 系统会自动校验数据完整性，缺失必填字段将被跳过</p>
              <p>• 已存在的基准（通过code匹配）将被更新</p>
              <p>• 导入完成后自动标记受影响的资产</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
