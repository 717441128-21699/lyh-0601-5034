import { Router } from 'express';
import { authMiddleware, roleMiddleware, AuthRequest } from '../middleware/auth';
import { listLogs, getHighRiskAlerts, listNotificationConfigs, updateNotificationConfig } from '../daos/log.dao';

const router = Router();

router.use(authMiddleware);
router.use(roleMiddleware(['admin', 'auditor']));

router.get('/', (req, res) => {
  const { userId, action, resourceType, startDate, endDate, search } = req.query;
  const logs = listLogs({
    userId: userId ? parseInt(userId as string) : undefined,
    action: action as string,
    resourceType: resourceType as string,
    startDate: startDate as string,
    endDate: endDate as string,
    search: search as string,
  });
  res.json({ success: true, data: logs });
});

router.get('/alerts', (req, res) => {
  const alerts = getHighRiskAlerts();
  res.json({ success: true, data: alerts });
});

router.get('/notifications', (req: AuthRequest, res) => {
  if (req.user?.role !== 'admin') {
    res.status(403).json({ success: false, error: '权限不足' });
    return;
  }
  const configs = listNotificationConfigs();
  res.json({ success: true, data: configs });
});

router.put('/notifications/:id', (req: AuthRequest, res) => {
  if (req.user?.role !== 'admin') {
    res.status(403).json({ success: false, error: '权限不足' });
    return;
  }

  const id = parseInt(req.params.id);
  const { enabled, webhookUrl, emailList } = req.body;

  updateNotificationConfig(id, { enabled, webhookUrl, emailList });

  res.json({ success: true, message: '通知配置更新成功' });
});

export default router;
