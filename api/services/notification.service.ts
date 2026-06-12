import { listNotificationConfigs } from '../daos/log.dao';

export async function sendWecomAlert(message: string): Promise<boolean> {
  try {
    const configs = listNotificationConfigs();
    const wecomConfig = configs.find(c => c.type === 'wecom_alert' && c.enabled);
    if (!wecomConfig?.webhookUrl) {
      console.log('企业微信通知未配置或禁用，跳过推送');
      return false;
    }

    const response = await fetch(wecomConfig.webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        msgtype: 'markdown',
        markdown: { content: message }
      })
    });

    const result = await response.json();
    return result.errcode === 0;
  } catch (err) {
    console.error('发送企业微信通知失败:', err);
    return false;
  }
}

export async function sendHighRiskAlert(ticket: {
  id: number;
  title: string;
  severity: string;
  assetName?: string;
  deadline: string;
  assignee?: string;
}): Promise<void> {
  const severityColor = ticket.severity === 'high' ? 'warning' : ticket.severity === 'medium' ? 'info' : 'comment';
  const severityText = ticket.severity === 'high' ? '高危' : ticket.severity === 'medium' ? '中危' : '低危';

  const message = `
<font color="warning">【安全告警】</font>

**${severityText}安全偏离项待处理**

> **工单编号**: #${ticket.id}
> **标题**: ${ticket.title}
> **资产**: ${ticket.assetName || '未知'}
> **责任人**: ${ticket.assignee || '未分配'}
> **截止时间**: ${ticket.deadline}

请相关人员尽快处理，超时将自动升级至部门主管。
  `.trim();

  await sendWecomAlert(message);
}

export async function sendEscalationAlert(ticket: {
  id: number;
  title: string;
  severity: string;
  assetName?: string;
  assignee?: string;
  escalatedToName?: string;
}): Promise<void> {
  const message = `
<font color="warning">【工单升级通知】</font>

**安全整改工单已超时，已升级至部门主管**

> **工单编号**: #${ticket.id}
> **标题**: ${ticket.title}
> **资产**: ${ticket.assetName || '未知'}
> **原责任人**: ${ticket.assignee || '未知'}
> **升级至**: ${ticket.escalatedToName || '部门主管'}

请部门主管关注并协调处理。
  `.trim();

  await sendWecomAlert(message);
}

export async function sendReminderAlert(ticket: {
  id: number;
  title: string;
  severity: string;
  assetName?: string;
  deadline: string;
  assignee?: string;
}): Promise<void> {
  const message = `
<font color="info">【催办通知】</font>

**安全整改工单待处理提醒**

> **工单编号**: #${ticket.id}
> **标题**: ${ticket.title}
> **资产**: ${ticket.assetName || '未知'}
> **责任人**: ${ticket.assignee || '未分配'}
> **截止时间**: ${ticket.deadline}

请尽快处理，避免影响安全合规。
  `.trim();

  await sendWecomAlert(message);
}
