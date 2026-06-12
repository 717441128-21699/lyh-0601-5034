import { Router } from 'express';
import { authMiddleware, roleMiddleware, AuthRequest, getClientIp } from '../middleware/auth';
import { listScanTasks, getScanTaskById, createScanTask, getScanResults } from '../daos/scan.dao';
import { addLog } from '../daos/log.dao';
import { runScanTask, createTicketsFromScanResults } from '../services/scan.service';

const router = Router();

router.use(authMiddleware);
router.use(roleMiddleware(['admin', 'engineer']));

router.get('/', (req, res) => {
  const tasks = listScanTasks();
  res.json({ success: true, data: tasks });
});

router.get('/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const task = getScanTaskById(id);
  if (!task) {
    res.status(404).json({ success: false, error: '扫描任务不存在' });
    return;
  }
  res.json({ success: true, data: task });
});

router.get('/:id/results', (req, res) => {
  const id = parseInt(req.params.id);
  const { isCompliant, severity } = req.query;
  
  const results = getScanResults(id, {
    isCompliant: isCompliant !== undefined ? isCompliant === 'true' : undefined,
    severity: severity as 'high' | 'medium' | 'low',
  });
  
  res.json({ success: true, data: results });
});

router.post('/', (req: AuthRequest, res) => {
  const { name, type, assetIds } = req.body;
  
  if (!name || !type || !Array.isArray(assetIds)) {
    res.status(400).json({ success: false, error: '必填字段缺失' });
    return;
  }

  const id = createScanTask({ name, type, assetIds });

  addLog({
    userId: req.user?.id,
    action: '创建扫描任务',
    resourceType: 'scan_task',
    resourceId: id,
    details: `创建扫描任务: ${name}`,
    ip: getClientIp(req),
  });

  res.json({ success: true, data: { id }, message: '扫描任务创建成功' });
});

router.post('/:id/run', (req: AuthRequest, res) => {
  const id = parseInt(req.params.id);
  const task = getScanTaskById(id);
  
  if (!task) {
    res.status(404).json({ success: false, error: '扫描任务不存在' });
    return;
  }

  if (task.status === 'running') {
    res.status(400).json({ success: false, error: '扫描任务正在运行中' });
    return;
  }

  addLog({
    userId: req.user?.id,
    action: '执行扫描任务',
    resourceType: 'scan_task',
    resourceId: id,
    details: `手动执行扫描任务: ${task.name}`,
    ip: getClientIp(req),
  });

  runScanTask(id, req.user?.id || 1).catch(err => {
    console.error('扫描任务执行失败:', err);
  });

  res.json({ success: true, message: '扫描任务已启动' });
});

router.post('/:id/create-tickets', async (req: AuthRequest, res) => {
  const id = parseInt(req.params.id);
  const ticketIds = await createTicketsFromScanResults(id, req.user?.id || 1);
  res.json({ success: true, data: { ticketIds }, message: `已生成 ${ticketIds.length} 个工单` });
});

export default router;
