import { Router } from 'express';
import { authMiddleware, roleMiddleware, AuthRequest, getClientIp } from '../middleware/auth';
import { listAssets, getAssetById, createAsset, updateAsset, deleteAsset } from '../daos/asset.dao';
import { addLog } from '../daos/log.dao';
import { AssetType, AssetStatus } from '../../shared/types';

const router = Router();

router.use(authMiddleware);
router.use(roleMiddleware(['admin', 'engineer', 'manager']));

router.get('/', (req, res) => {
  const { type, departmentId, status, search } = req.query;
  const assets = listAssets({
    type: type as AssetType,
    departmentId: departmentId ? parseInt(departmentId as string) : undefined,
    status: status as AssetStatus,
    search: search as string,
  });
  res.json({ success: true, data: assets });
});

router.get('/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const asset = getAssetById(id);
  if (!asset) {
    res.status(404).json({ success: false, error: '资产不存在' });
    return;
  }
  res.json({ success: true, data: asset });
});

router.post('/', (req: AuthRequest, res) => {
  const { name, type, ip, os, departmentId, ownerId, groupName } = req.body;
  
  if (!name || !type || !ip || !departmentId || !ownerId) {
    res.status(400).json({ success: false, error: '必填字段缺失' });
    return;
  }

  const id = createAsset({
    name, type, ip, os, departmentId, ownerId, groupName,
  });

  addLog({
    userId: req.user?.id,
    action: '创建资产',
    resourceType: 'asset',
    resourceId: id,
    details: `创建资产: ${name}`,
    ip: getClientIp(req),
  });

  res.json({ success: true, data: { id }, message: '资产创建成功' });
});

router.put('/:id', (req: AuthRequest, res) => {
  const id = parseInt(req.params.id);
  const { name, type, ip, os, departmentId, ownerId, groupName, status } = req.body;

  const existing = getAssetById(id);
  if (!existing) {
    res.status(404).json({ success: false, error: '资产不存在' });
    return;
  }

  const updated = updateAsset(id, {
    name, type, ip, os, departmentId, ownerId, groupName, status,
  });

  addLog({
    userId: req.user?.id,
    action: '更新资产',
    resourceType: 'asset',
    resourceId: id,
    details: `更新资产: ${existing.name}`,
    ip: getClientIp(req),
  });

  res.json({ success: true, data: { updated }, message: '资产更新成功' });
});

router.delete('/:id', (req: AuthRequest, res) => {
  const id = parseInt(req.params.id);
  const existing = getAssetById(id);
  if (!existing) {
    res.status(404).json({ success: false, error: '资产不存在' });
    return;
  }

  deleteAsset(id);

  addLog({
    userId: req.user?.id,
    action: '删除资产',
    resourceType: 'asset',
    resourceId: id,
    details: `删除资产: ${existing.name}`,
    ip: getClientIp(req),
  });

  res.json({ success: true, message: '资产删除成功' });
});

export default router;
