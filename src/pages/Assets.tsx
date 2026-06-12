import { useState, useEffect } from 'react';
import { Plus, Search, Edit2, Trash2, Server, Monitor, Globe } from 'lucide-react';
import { assetApi } from '../lib/api';
import type { Asset } from '../../shared/types';
import dayjs from 'dayjs';

export function Assets() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  useEffect(() => {
    loadAssets();
  }, [search, typeFilter]);

  const loadAssets = async () => {
    try {
      setLoading(true);
      const res = await assetApi.list({
        search: search || undefined,
        type: typeFilter || undefined,
      });
      if (res.success && res.data) {
        setAssets(res.data);
      }
    } catch (err) {
      console.error('加载资产列表失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'server': return <Server className="w-5 h-5 text-blue-500" />;
      case 'application': return <Globe className="w-5 h-5 text-green-500" />;
      case 'database': return <Monitor className="w-5 h-5 text-purple-500" />;
      default: return <Server className="w-5 h-5 text-gray-500" />;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'server': return '服务器';
      case 'application': return '应用系统';
      case 'database': return '数据库';
      default: return type;
    }
  };

  const getStatusBadge = (status: string) => {
    const isActive = status === 'active';
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
        isActive 
          ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' 
          : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
      }`}>
        <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${isActive ? 'bg-green-500' : 'bg-gray-400'}`} />
        {isActive ? '在线' : '离线'}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-col sm:flex-row gap-4 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="搜索资产名称、IP..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-10"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="input max-w-xs"
          >
            <option value="">全部类型</option>
            <option value="server">服务器</option>
            <option value="application">应用系统</option>
            <option value="database">数据库</option>
          </select>
        </div>
        <button className="btn-primary flex items-center gap-2">
          <Plus className="w-5 h-5" />
          新增资产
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
                  <th className="table-header">资产信息</th>
                  <th className="table-header">类型</th>
                  <th className="table-header">IP地址</th>
                  <th className="table-header">操作系统</th>
                  <th className="table-header">所属部门</th>
                  <th className="table-header">责任人</th>
                  <th className="table-header">状态</th>
                  <th className="table-header">更新时间</th>
                  <th className="table-header text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-dark-border">
                {assets.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="table-cell text-center text-gray-500 dark:text-gray-400 py-12">
                      暂无资产数据
                    </td>
                  </tr>
                ) : (
                  assets.map((asset) => (
                    <tr key={asset.id} className="table-row">
                      <td className="table-cell">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gray-100 dark:bg-dark-border rounded-lg flex items-center justify-center">
                            {getTypeIcon(asset.type)}
                          </div>
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">{asset.name}</p>
                            {asset.groupName && (
                              <p className="text-xs text-gray-500 dark:text-gray-400">{asset.groupName}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="table-cell">
                        <span className="text-sm text-gray-700 dark:text-gray-300">
                          {getTypeLabel(asset.type)}
                        </span>
                      </td>
                      <td className="table-cell">
                        <code className="text-sm font-mono text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-dark-border px-2 py-1 rounded">
                          {asset.ip}
                        </code>
                      </td>
                      <td className="table-cell text-sm text-gray-700 dark:text-gray-300">
                        {asset.os}
                      </td>
                      <td className="table-cell text-sm text-gray-700 dark:text-gray-300">
                        {asset.departmentName}
                      </td>
                      <td className="table-cell text-sm text-gray-700 dark:text-gray-300">
                        {asset.owner}
                      </td>
                      <td className="table-cell">
                        {getStatusBadge(asset.status)}
                      </td>
                      <td className="table-cell text-sm text-gray-500 dark:text-gray-400">
                        {dayjs(asset.updatedAt).format('YYYY-MM-DD HH:mm')}
                      </td>
                      <td className="table-cell text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button className="p-2 hover:bg-gray-100 dark:hover:bg-dark-border rounded-lg transition-colors">
                            <Edit2 className="w-4 h-4 text-gray-500" />
                          </button>
                          <button className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
                            <Trash2 className="w-4 h-4 text-red-500" />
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
