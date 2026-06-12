import { Router } from 'express';
import Papa from 'papaparse';
import { authMiddleware, roleMiddleware, AuthRequest, getClientIp } from '../middleware/auth';
import { 
  listBenchmarks, 
  getBenchmarkById, 
  createBenchmark, 
  updateBenchmark, 
  deleteBenchmark,
  listCategories,
  upsertBenchmark
} from '../daos/benchmark.dao';
import { listAssets } from '../daos/asset.dao';
import { addLog } from '../daos/log.dao';
import { Severity, BenchmarkImportResult } from '../../shared/types';

const router = Router();

router.use(authMiddleware);
router.use(roleMiddleware(['admin']));

router.get('/', (req, res) => {
  const { category, severity, search } = req.query;
  const benchmarks = listBenchmarks({
    category: category as string,
    severity: severity as Severity,
    search: search as string,
  });
  res.json({ success: true, data: benchmarks });
});

router.get('/categories', (req, res) => {
  const categories = listCategories();
  res.json({ success: true, data: categories });
});

router.get('/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const benchmark = getBenchmarkById(id);
  if (!benchmark) {
    res.status(404).json({ success: false, error: '基准不存在' });
    return;
  }
  res.json({ success: true, data: benchmark });
});

router.post('/', (req: AuthRequest, res) => {
  const { code, category, name, description, expectedValue, severity, version } = req.body;
  
  if (!code || !category || !name || !expectedValue || !severity) {
    res.status(400).json({ success: false, error: '必填字段缺失' });
    return;
  }

  const existing = getBenchmarkById(parseInt(code)) || getBenchmarkById(0);
  if (existing) {
    res.status(400).json({ success: false, error: '基准编码已存在' });
    return;
  }

  const id = createBenchmark({
    code, category, name, description, expectedValue, severity, version,
  });

  addLog({
    userId: req.user?.id,
    action: '创建安全基准',
    resourceType: 'benchmark',
    resourceId: id,
    details: `创建安全基准: ${code} - ${name}`,
    ip: getClientIp(req),
  });

  res.json({ success: true, data: { id }, message: '基准创建成功' });
});

router.put('/:id', (req: AuthRequest, res) => {
  const id = parseInt(req.params.id);
  const { code, category, name, description, expectedValue, severity, version } = req.body;

  const existing = getBenchmarkById(id);
  if (!existing) {
    res.status(404).json({ success: false, error: '基准不存在' });
    return;
  }

  updateBenchmark(id, {
    code, category, name, description, expectedValue, severity, version,
  });

  addLog({
    userId: req.user?.id,
    action: '更新安全基准',
    resourceType: 'benchmark',
    resourceId: id,
    details: `更新安全基准: ${existing.code} - ${existing.name}`,
    ip: getClientIp(req),
  });

  res.json({ success: true, message: '基准更新成功' });
});

router.delete('/:id', (req: AuthRequest, res) => {
  const id = parseInt(req.params.id);
  const existing = getBenchmarkById(id);
  if (!existing) {
    res.status(404).json({ success: false, error: '基准不存在' });
    return;
  }

  deleteBenchmark(id);

  addLog({
    userId: req.user?.id,
    action: '删除安全基准',
    resourceType: 'benchmark',
    resourceId: id,
    details: `删除安全基准: ${existing.code} - ${existing.name}`,
    ip: getClientIp(req),
  });

  res.json({ success: true, message: '基准删除成功' });
});

router.post('/import', (req: AuthRequest, res) => {
  const csvContent = req.body.csv;
  
  if (!csvContent) {
    res.status(400).json({ success: false, error: '未提供CSV数据' });
    return;
  }

  const result = Papa.parse(csvContent, {
    header: true,
    skipEmptyLines: true,
  });

  const rows = result.data as Record<string, string>[];
  const errors: string[] = [];
  let valid = 0;
  const affectedAssetIds = new Set<number>();

  const allBenchmarks = listBenchmarks();
  const assets = listAssets();

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const lineNum = i + 2;

    if (!row.code || !row.category || !row.name || !row.expectedValue || !row.severity) {
      errors.push(`第 ${lineNum} 行: 必填字段缺失`);
      continue;
    }

    if (!['high', 'medium', 'low'].includes(row.severity)) {
      errors.push(`第 ${lineNum} 行: 严重程度必须是 high/medium/low`);
      continue;
    }

    try {
      const upsertResult = upsertBenchmark({
        code: row.code.trim(),
        category: row.category.trim(),
        name: row.name.trim(),
        description: row.description?.trim(),
        expectedValue: row.expectedValue.trim(),
        severity: row.severity as Severity,
        version: row.version?.trim() || '1.0',
      });

      valid++;

      const existingBenchmark = allBenchmarks.find(b => b.code === row.code.trim());
      if (existingBenchmark && (
        existingBenchmark.expectedValue !== row.expectedValue.trim() ||
        existingBenchmark.severity !== row.severity
      )) {
        assets.forEach(asset => affectedAssetIds.add(asset.id));
      }
    } catch (err) {
      errors.push(`第 ${lineNum} 行: ${(err as Error).message}`);
    }
  }

  addLog({
    userId: req.user?.id,
    action: '导入安全基准',
    resourceType: 'benchmark',
    details: `导入CSV基准，共 ${rows.length} 条，成功 ${valid} 条，失败 ${errors.length} 条`,
    ip: getClientIp(req),
  });

  const response: BenchmarkImportResult = {
    success: errors.length === 0,
    total: rows.length,
    valid,
    invalid: errors.length,
    errors,
    affectedAssets: Array.from(affectedAssetIds),
  };

  res.json({ success: true, data: response });
});

export default router;
