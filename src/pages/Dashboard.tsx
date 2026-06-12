import { useState, useEffect } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { 
  ShieldCheck, Server, AlertTriangle, Clock, TrendingUp,
  ChevronRight, Activity, FileCheck
} from 'lucide-react';
import { reportApi, ticketApi, scanApi } from '../lib/api';
import type { DashboardStats, Ticket, ScanTask } from '../../shared/types';
import { SeverityBadge, StatusBadge } from '../components/Badges';
import dayjs from 'dayjs';

const COLORS = ['#ef4444', '#f59e0b', '#22c55e'];

export function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [urgentTickets, setUrgentTickets] = useState<Ticket[]>([]);
  const [recentScans, setRecentScans] = useState<ScanTask[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [statsRes, ticketsRes, scansRes] = await Promise.all([
        reportApi.getDashboard(),
        ticketApi.list(),
        scanApi.list(),
      ]);

      if (statsRes.success && statsRes.data) {
        setStats(statsRes.data);
      }
      if (ticketsRes.success && ticketsRes.data) {
        setUrgentTickets(ticketsRes.data.slice(0, 5));
      }
      if (scansRes.success && scansRes.data) {
        setRecentScans(scansRes.data.slice(0, 5));
      }
    } catch (err) {
      console.error('加载仪表盘数据失败:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !stats) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const statCards = [
    {
      title: '合规率',
      value: `${stats.complianceRate}%`,
      icon: ShieldCheck,
      color: 'bg-green-500',
      bgColor: 'bg-green-50 dark:bg-green-900/20',
      textColor: 'text-green-600 dark:text-green-400',
      change: '+2.3%',
      positive: true,
    },
    {
      title: '资产总数',
      value: stats.totalAssets.toString(),
      icon: Server,
      color: 'bg-blue-500',
      bgColor: 'bg-blue-50 dark:bg-blue-900/20',
      textColor: 'text-blue-600 dark:text-blue-400',
      change: null,
      positive: true,
    },
    {
      title: '未修复项',
      value: (stats.openTickets.high + stats.openTickets.medium + stats.openTickets.low).toString(),
      icon: AlertTriangle,
      color: 'bg-red-500',
      bgColor: 'bg-red-50 dark:bg-red-900/20',
      textColor: 'text-red-600 dark:text-red-400',
      change: '-5',
      positive: true,
      subValues: [
        { label: '高危', value: stats.openTickets.high, color: 'text-red-500' },
        { label: '中危', value: stats.openTickets.medium, color: 'text-amber-500' },
        { label: '低危', value: stats.openTickets.low, color: 'text-green-500' },
      ],
    },
    {
      title: '平均修复时长',
      value: `${stats.avgResolutionTime}h`,
      icon: Clock,
      color: 'bg-purple-500',
      bgColor: 'bg-purple-50 dark:bg-purple-900/20',
      textColor: 'text-purple-600 dark:text-purple-400',
      change: '-8h',
      positive: true,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <div key={index} className="card p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">{card.title}</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">{card.value}</p>
                  {card.change && (
                    <p className={`text-sm mt-1 ${card.positive ? 'text-green-500' : 'text-red-500'}`}>
                      <TrendingUp className="w-4 h-4 inline mr-1" />
                      {card.change}
                    </p>
                  )}
                  {card.subValues && (
                    <div className="flex gap-3 mt-2">
                      {card.subValues.map((sub, i) => (
                        <span key={i} className={`text-xs ${sub.color} font-medium`}>
                          {sub.label}: {sub.value}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className={`${card.bgColor} p-3 rounded-xl`}>
                  <Icon className={`w-6 h-6 ${card.textColor}`} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card">
          <div className="card-header flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary-600" />
              合规率趋势
            </h3>
            <span className="text-sm text-gray-500 dark:text-gray-400">最近7天</span>
          </div>
          <div className="card-body h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.complianceTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis 
                  dataKey="date" 
                  stroke="#6b7280" 
                  fontSize={12}
                  tickFormatter={(value) => value.slice(5)}
                />
                <YAxis 
                  stroke="#6b7280" 
                  fontSize={12} 
                  domain={[0, 100]}
                  tickFormatter={(value) => `${value}%`}
                />
                <Tooltip 
                  formatter={(value: number) => [`${value}%`, '合规率']}
                  labelFormatter={(label) => `日期: ${label}`}
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="rate" 
                  stroke="#3b82f6" 
                  strokeWidth={3}
                  dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, fill: '#2563eb' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              严重程度分布
            </h3>
          </div>
          <div className="card-body h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.severityDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {stats.severityDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              紧急工单
            </h3>
            <button className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1">
              查看全部 <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="divide-y divide-gray-200 dark:divide-dark-border">
            {urgentTickets.length === 0 ? (
              <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                暂无紧急工单
              </div>
            ) : (
              urgentTickets.map((ticket) => (
                <div key={ticket.id} className="p-4 hover:bg-gray-50 dark:hover:bg-dark-border/30 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <SeverityBadge severity={ticket.severity} />
                        <StatusBadge status={ticket.status} />
                      </div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {ticket.title}
                      </p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-gray-500 dark:text-gray-400">
                        <span>资产: {ticket.assetName}</span>
                        <span>责任人: {ticket.assignee}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-500 dark:text-gray-400">截止时间</p>
                      <p className={`text-sm font-medium ${
                        dayjs(ticket.deadline).isBefore(dayjs()) 
                          ? 'text-red-500' 
                          : 'text-gray-700 dark:text-gray-300'
                      }`}>
                        {dayjs(ticket.deadline).format('MM-DD HH:mm')}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              <FileCheck className="w-5 h-5 text-primary-500" />
              最近扫描
            </h3>
            <button className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1">
              查看全部 <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="divide-y divide-gray-200 dark:divide-dark-border">
            {recentScans.length === 0 ? (
              <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                暂无扫描记录
              </div>
            ) : (
              recentScans.map((scan) => (
                <div key={scan.id} className="p-4 hover:bg-gray-50 dark:hover:bg-dark-border/30 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {scan.name}
                      </p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-gray-500 dark:text-gray-400">
                        <span>
                          <span className={`inline-block w-2 h-2 rounded-full mr-1 ${
                            scan.status === 'completed' ? 'bg-green-500' :
                            scan.status === 'running' ? 'bg-blue-500 animate-pulse' :
                            scan.status === 'failed' ? 'bg-red-500' : 'bg-gray-500'
                          }`} />
                          {scan.status === 'completed' ? '已完成' :
                           scan.status === 'running' ? '进行中' :
                           scan.status === 'failed' ? '失败' : '待执行'}
                        </span>
                        <span>类型: {scan.type === 'scheduled' ? '定时' : '手动'}</span>
                      </div>
                      {scan.resultCount && (
                        <div className="flex items-center gap-3 mt-2 text-xs">
                          <span className="text-green-500">合规: {scan.resultCount.compliant}</span>
                          <span className="text-red-500">高危: {scan.resultCount.high}</span>
                          <span className="text-amber-500">中危: {scan.resultCount.medium}</span>
                          <span className="text-green-500">低危: {scan.resultCount.low}</span>
                        </div>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-500 dark:text-gray-400">执行时间</p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">
                        {dayjs(scan.createdAt).format('MM-DD HH:mm')}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
