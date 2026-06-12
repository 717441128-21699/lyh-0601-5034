import { Router } from 'express';
import { authMiddleware, roleMiddleware, AuthRequest, getClientIp } from '../middleware/auth';
import { 
  listTickets, 
  getTicketById, 
  updateTicket, 
  addTicketHistory, 
  getTicketHistory,
  countOpenTicketsBySeverity
} from '../daos/ticket.dao';
import { addLog } from '../daos/log.dao';
import { recheckTicket } from '../services/scan.service';
import { TicketStatus, Severity } from '../../shared/types';

const router = Router();

router.use(authMiddleware);

router.get('/', (req: AuthRequest, res) => {
  const { status, severity, assigneeId, assetId, escalatedTo, search } = req.query;
  
  let filters: Parameters<typeof listTickets>[0] = {};
  if (status) filters.status = status as TicketStatus;
  if (severity) filters.severity = severity as Severity;
  if (assigneeId) filters.assigneeId = parseInt(assigneeId as string);
  if (assetId) filters.assetId = parseInt(assetId as string);
  if (escalatedTo) filters.escalatedTo = parseInt(escalatedTo as string);
  if (search) filters.search = search as string;

  if (req.user?.role === 'engineer') {
    filters.assigneeId = req.user.id;
  } else if (req.user?.role === 'manager') {
    filters.escalatedTo = req.user.id;
  }

  const tickets = listTickets(filters);
  res.json({ success: true, data: tickets });
});

router.get('/stats/summary', (req, res) => {
  const stats = countOpenTicketsBySeverity();
  res.json({ success: true, data: stats });
});

router.get('/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const ticket = getTicketById(id);
  if (!ticket) {
    res.status(404).json({ success: false, error: '工单不存在' });
    return;
  }
  res.json({ success: true, data: ticket });
});

router.get('/:id/history', (req, res) => {
  const id = parseInt(req.params.id);
  const history = getTicketHistory(id);
  res.json({ success: true, data: history });
});

router.put('/:id/resolve', (req: AuthRequest, res) => {
  const id = parseInt(req.params.id);
  const { resolution } = req.body;
  
  const ticket = getTicketById(id);
  if (!ticket) {
    res.status(404).json({ success: false, error: '工单不存在' });
    return;
  }

  updateTicket(id, {
    status: 'rechecking',
    resolution,
  });

  addTicketHistory({
    ticketId: id,
    action: '提交整改',
    userId: req.user?.id || 1,
    comment: resolution,
  });

  addLog({
    userId: req.user?.id,
    action: '提交工单整改',
    resourceType: 'ticket',
    resourceId: id,
    details: `工单 #${id} 提交整改结果`,
    ip: getClientIp(req),
  });

  res.json({ success: true, message: '整改结果已提交，等待复检' });
});

router.post('/:id/recheck', (req: AuthRequest, res) => {
  const id = parseInt(req.params.id);
  const { comment } = req.body;
  
  const ticket = getTicketById(id);
  if (!ticket) {
    res.status(404).json({ success: false, error: '工单不存在' });
    return;
  }

  if (ticket.status !== 'rechecking') {
    res.status(400).json({ success: false, error: '工单状态不支持复检' });
    return;
  }

  addTicketHistory({
    ticketId: id,
    action: '触发复检',
    userId: req.user?.id || 1,
    comment: comment || '自动复检',
  });

  recheckTicket(id, req.user?.id || 1).then(isPassed => {
    addLog({
      userId: req.user?.id,
      action: isPassed ? '复检通过' : '复检不通过',
      resourceType: 'ticket',
      resourceId: id,
      details: `工单 #${id} 复检${isPassed ? '通过' : '不通过'}`,
      ip: getClientIp(req),
    });
  });

  res.json({ success: true, message: '复检已触发' });
});

router.put('/:id/escalate', (req: AuthRequest, res) => {
  const id = parseInt(req.params.id);
  const { escalatedTo } = req.body;
  
  const ticket = getTicketById(id);
  if (!ticket) {
    res.status(404).json({ success: false, error: '工单不存在' });
    return;
  }

  updateTicket(id, {
    escalatedTo: parseInt(escalatedTo),
  });

  addTicketHistory({
    ticketId: id,
    action: '升级工单',
    userId: req.user?.id || 1,
    comment: `升级至主管处理`,
  });

  addLog({
    userId: req.user?.id,
    action: '升级工单',
    resourceType: 'ticket',
    resourceId: id,
    details: `工单 #${id} 已升级`,
    ip: getClientIp(req),
  });

  res.json({ success: true, message: '工单已升级' });
});

router.put('/:id/assign', authMiddleware, roleMiddleware(['admin']), (req: AuthRequest, res) => {
  const id = parseInt(req.params.id);
  const { assigneeId } = req.body;
  
  const ticket = getTicketById(id);
  if (!ticket) {
    res.status(404).json({ success: false, error: '工单不存在' });
    return;
  }

  updateTicket(id, {
    assigneeId: parseInt(assigneeId),
    status: 'processing',
  });

  addTicketHistory({
    ticketId: id,
    action: '分配工单',
    userId: req.user?.id || 1,
    comment: `重新分配工单`,
  });

  addLog({
    userId: req.user?.id,
    action: '分配工单',
    resourceType: 'ticket',
    resourceId: id,
    ip: getClientIp(req),
  });

  res.json({ success: true, message: '工单已重新分配' });
});

export default router;
