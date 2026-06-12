import { useState, useEffect } from 'react';
import { Search, Filter, Clock, User, Eye } from 'lucide-react';
import { ticketApi } from '../lib/api';
import type { Ticket } from '../../shared/types';
import { SeverityBadge, StatusBadge } from '../components/Badges';
import dayjs from 'dayjs';

export function Tickets() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');

  useEffect(() => {
    loadTickets();
  }, [search, statusFilter, severityFilter]);

  const loadTickets = async () => {
    try {
      setLoading(true);
      const res = await ticketApi.list({
        search: search || undefined,
        status: statusFilter || undefined,
        severity: severityFilter || undefined,
      });
      if (res.success && res.data) {
        setTickets(res.data);
      }
    } catch (err) {
      console.error('加载工单列表失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const getDeadlineStatus = (deadline: string) => {
    const now = dayjs();
    const deadlineDate = dayjs(deadline);
    const diffHours = deadlineDate.diff(now, 'hour');

    if (diffHours < 0) {
      return { text: '已超时', class: 'text-red-500', urgent: true };
    } else if (diffHours <= 24) {
      return { text: `${Math.ceil(diffHours)}小时后到期`, class: 'text-amber-500', urgent: true };
    } else {
      return { text: deadlineDate.format('YYYY-MM-DD HH:mm'), class: 'text-gray-500', urgent: false };
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-col sm:flex-row gap-4 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="搜索工单标题、描述..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-10"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input max-w-xs"
          >
            <option value="">全部状态</option>
            <option value="pending">待处理</option>
            <option value="processing">处理中</option>
            <option value="rechecking">复检中</option>
            <option value="closed">已关闭</option>
            <option value="rejected">已退回</option>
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
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg flex items-center justify-center">
              <Clock className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {tickets.filter(t => t.status === 'pending').length}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">待处理</p>
            </div>
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
              <User className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {tickets.filter(t => t.status === 'processing').length}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">处理中</p>
            </div>
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
              <Filter className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {tickets.filter(t => t.status === 'rechecking').length}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">复检中</p>
            </div>
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
              <Eye className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {tickets.filter(t => t.status === 'closed').length}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">已关闭</p>
            </div>
          </div>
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
                  <th className="table-header">工单信息</th>
                  <th className="table-header">严重程度</th>
                  <th className="table-header">状态</th>
                  <th className="table-header">关联资产</th>
                  <th className="table-header">责任人</th>
                  <th className="table-header">截止时间</th>
                  <th className="table-header">复检次数</th>
                  <th className="table-header text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-dark-border">
                {tickets.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="table-cell text-center text-gray-500 dark:text-gray-400 py-12">
                      暂无工单数据
                    </td>
                  </tr>
                ) : (
                  tickets.map((ticket) => {
                    const deadlineStatus = getDeadlineStatus(ticket.deadline);
                    return (
                      <tr key={ticket.id} className="table-row">
                        <td className="table-cell">
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white truncate max-w-xs">
                              {ticket.title}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              #{ticket.id} · {ticket.benchmark?.category}
                            </p>
                          </div>
                        </td>
                        <td className="table-cell">
                          <SeverityBadge severity={ticket.severity} />
                        </td>
                        <td className="table-cell">
                          <StatusBadge status={ticket.status} />
                        </td>
                        <td className="table-cell text-sm text-gray-700 dark:text-gray-300">
                          {ticket.assetName}
                        </td>
                        <td className="table-cell text-sm text-gray-700 dark:text-gray-300">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center">
                              <span className="text-xs font-medium text-primary-600 dark:text-primary-400">
                                {ticket.assignee?.charAt(0)}
                              </span>
                            </div>
                            {ticket.assignee}
                          </div>
                          {ticket.escalatedToName && (
                            <p className="text-xs text-red-500 mt-1">
                              已升级至: {ticket.escalatedToName}
                            </p>
                          )}
                        </td>
                        <td className="table-cell">
                          <span className={`text-sm ${deadlineStatus.class} ${deadlineStatus.urgent ? 'font-medium' : ''}`}>
                            {deadlineStatus.text}
                          </span>
                        </td>
                        <td className="table-cell text-sm text-gray-700 dark:text-gray-300">
                          {ticket.recheckCount || 0}
                        </td>
                        <td className="table-cell text-right">
                          <button className="btn-secondary text-xs py-1 px-3">
                            查看详情
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
