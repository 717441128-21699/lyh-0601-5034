import { useState, useEffect } from 'react';
import { Bell, Mail, Save, TestTube, AlertCircle, CheckCircle } from 'lucide-react';
import { logApi } from '../lib/api';
import type { NotificationConfig } from '../../shared/types';

export function Settings() {
  const [configs, setConfigs] = useState<NotificationConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [testingId, setTestingId] = useState<number | null>(null);
  const [testResult, setTestResult] = useState<{ id: number; success: boolean } | null>(null);

  useEffect(() => {
    loadConfigs();
  }, []);

  const loadConfigs = async () => {
    try {
      setLoading(true);
      const res = await logApi.getNotificationConfigs();
      if (res.success && res.data) {
        setConfigs(res.data);
      }
    } catch (err) {
      console.error('加载通知配置失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (id: number, data: Partial<NotificationConfig>) => {
    try {
      setSavingId(id);
      const res = await logApi.updateNotificationConfig(id, data);
      if (res.success) {
        await loadConfigs();
      }
    } catch (err) {
      console.error('保存配置失败:', err);
    } finally {
      setSavingId(null);
    }
  };

  const handleTest = async (id: number) => {
    try {
      setTestingId(id);
      setTestResult(null);
      const res = await logApi.testNotification(id);
      if (res.success && res.data) {
        setTestResult({ id, success: res.data.success });
        setTimeout(() => setTestResult(null), 3000);
      }
    } catch (err) {
      console.error('测试通知失败:', err);
      setTestResult({ id, success: false });
      setTimeout(() => setTestResult(null), 3000);
    } finally {
      setTestingId(null);
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'wecom_alert': return '企业微信告警';
      case 'email_notify': return '邮件通知';
      case 'sms_notify': return '短信通知';
      default: return type;
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'wecom_alert': return <Bell className="w-5 h-5" />;
      case 'email_notify': return <Mail className="w-5 h-5" />;
      default: return <Bell className="w-5 h-5" />;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">通知配置</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          配置系统告警通知方式，高风险偏离项将实时推送到配置的渠道。
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {loading ? (
          Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="card animate-pulse">
              <div className="h-40" />
            </div>
          ))
        ) : (
          configs.map((config) => (
            <div key={config.id} className="card">
              <div className="card-header flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                    config.enabled 
                      ? 'bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400' 
                      : 'bg-gray-100 text-gray-400 dark:bg-dark-border dark:text-gray-500'
                  }`}>
                    {getTypeIcon(config.type)}
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900 dark:text-white">
                      {getTypeLabel(config.type)}
                    </h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {config.enabled ? '已启用' : '已禁用'}
                    </p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.enabled}
                    onChange={(e) => handleSave(config.id, { enabled: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary-600"></div>
                </label>
              </div>
              <div className="card-body space-y-4">
                {config.type === 'wecom_alert' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Webhook 地址
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={config.webhookUrl || ''}
                        onChange={(e) => handleSave(config.id, { webhookUrl: e.target.value })}
                        placeholder="https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=..."
                        className="input flex-1"
                        disabled={savingId === config.id}
                      />
                      <button
                        onClick={() => handleTest(config.id)}
                        disabled={testingId === config.id || !config.enabled || !config.webhookUrl}
                        className="btn-secondary flex items-center gap-2 disabled:opacity-50"
                      >
                        {testingId === config.id ? (
                          <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <TestTube className="w-4 h-4" />
                        )}
                        测试
                      </button>
                    </div>
                    {testResult && testResult.id === config.id && (
                      <div className={`mt-2 flex items-center gap-2 text-sm ${
                        testResult.success 
                          ? 'text-green-600 dark:text-green-400' 
                          : 'text-red-600 dark:text-red-400'
                      }`}>
                        {testResult.success ? (
                          <><CheckCircle className="w-4 h-4" /> 测试成功，消息已发送</>
                        ) : (
                          <><AlertCircle className="w-4 h-4" /> 测试失败，请检查Webhook地址</>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {config.type === 'email_notify' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        SMTP 服务器
                      </label>
                      <input
                        type="text"
                        value={config.smtpHost || ''}
                        onChange={(e) => handleSave(config.id, { smtpHost: e.target.value })}
                        placeholder="smtp.example.com"
                        className="input"
                        disabled={savingId === config.id}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          端口
                        </label>
                        <input
                          type="number"
                          value={config.smtpPort || ''}
                          onChange={(e) => handleSave(config.id, { smtpPort: parseInt(e.target.value) })}
                          placeholder="587"
                          className="input"
                          disabled={savingId === config.id}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          用户名
                        </label>
                        <input
                          type="text"
                          value={config.smtpUser || ''}
                          onChange={(e) => handleSave(config.id, { smtpUser: e.target.value })}
                          placeholder="user@example.com"
                          className="input"
                          disabled={savingId === config.id}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        密码
                      </label>
                      <input
                        type="password"
                        value={config.smtpPassword || ''}
                        onChange={(e) => handleSave(config.id, { smtpPassword: e.target.value })}
                        placeholder="••••••••"
                        className="input"
                        disabled={savingId === config.id}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        接收人邮箱（多个用逗号分隔）
                      </label>
                      <input
                        type="text"
                        value={config.emailRecipients || ''}
                        onChange={(e) => handleSave(config.id, { emailRecipients: e.target.value })}
                        placeholder="admin@example.com, manager@example.com"
                        className="input"
                        disabled={savingId === config.id}
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end pt-4 border-t border-gray-200 dark:border-dark-border">
                  <button
                    onClick={() => handleTest(config.id)}
                    disabled={testingId === config.id || !config.enabled}
                    className="btn-secondary flex items-center gap-2 mr-2 disabled:opacity-50"
                  >
                    <TestTube className="w-4 h-4" />
                    测试连接
                  </button>
                  <button
                    onClick={() => loadConfigs()}
                    className="btn-primary flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    保存配置
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">扫描调度配置</h3>
        </div>
        <div className="card-body">
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-dark-bg rounded-lg">
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white">每日自动扫描</h4>
                <p className="text-sm text-gray-500 dark:text-gray-400">每天凌晨 02:00 自动执行全量扫描</p>
              </div>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                <span className="w-2 h-2 rounded-full bg-green-500 mr-2 animate-pulse" />
                运行中
              </span>
            </div>
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-dark-bg rounded-lg">
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white">超时工单升级</h4>
                <p className="text-sm text-gray-500 dark:text-gray-400">每 4 小时检查超时工单，自动升级至部门主管并催办</p>
              </div>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                <span className="w-2 h-2 rounded-full bg-green-500 mr-2 animate-pulse" />
                运行中
              </span>
            </div>
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-dark-bg rounded-lg">
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white">每日合规报告</h4>
                <p className="text-sm text-gray-500 dark:text-gray-400">每天凌晨 01:00 自动生成合规态势报告</p>
              </div>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                <span className="w-2 h-2 rounded-full bg-green-500 mr-2 animate-pulse" />
                运行中
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
