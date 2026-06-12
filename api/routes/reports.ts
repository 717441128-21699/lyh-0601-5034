import { Router } from 'express';
import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';
import { authMiddleware, roleMiddleware, AuthRequest, getClientIp } from '../middleware/auth';
import { listReports, getReportById, createReport, getDashboardStats } from '../daos/report.dao';
import { countOpenTicketsBySeverity, getOverdueTickets } from '../daos/ticket.dao';
import { addLog } from '../daos/log.dao';
import { ReportType } from '../../shared/types';

const router = Router();

router.use(authMiddleware);

router.get('/dashboard', (req, res) => {
  const stats = getDashboardStats();
  res.json({ success: true, data: stats });
});

router.get('/', (req, res) => {
  const { type } = req.query;
  const reports = listReports(type as ReportType);
  res.json({ success: true, data: reports });
});

router.get('/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const report = getReportById(id);
  if (!report) {
    res.status(404).json({ success: false, error: '报告不存在' });
    return;
  }
  res.json({ success: true, data: report });
});

router.post('/generate', (req: AuthRequest, res) => {
  const { type } = req.body;
  const stats = getDashboardStats();
  const openTickets = countOpenTicketsBySeverity();
  
  const today = new Date();
  const period = type === 'daily' 
    ? today.toISOString().split('T')[0]
    : `自定义 ${today.toISOString().split('T')[0]}`;

  const statistics = JSON.stringify({
    openTickets,
    avgResolutionTime: stats.avgResolutionTime,
    complianceTrend: stats.complianceTrend,
    severityDistribution: stats.severityDistribution,
  });

  const id = createReport({
    type: (type as ReportType) || 'custom',
    period,
    complianceRate: stats.complianceRate,
    totalAssets: stats.totalAssets,
    compliantAssets: Math.round(stats.totalAssets * stats.complianceRate / 100),
    statistics,
    createdBy: req.user?.id || 1,
  });

  addLog({
    userId: req.user?.id,
    action: '生成合规报告',
    resourceType: 'report',
    resourceId: id,
    details: `生成合规态势报告: ${period}`,
    ip: getClientIp(req),
  });

  res.json({ success: true, data: { id }, message: '报告生成成功' });
});

router.get('/:id/export', (req: AuthRequest, res) => {
  const id = parseInt(req.params.id);
  const format = req.query.format as 'pdf' | 'excel';
  const report = getReportById(id);

  if (!report) {
    res.status(404).json({ success: false, error: '报告不存在' });
    return;
  }

  addLog({
    userId: req.user?.id,
    action: '导出报告',
    resourceType: 'report',
    resourceId: id,
    details: `导出报告 #${id} 为 ${format} 格式`,
    ip: getClientIp(req),
  });

  if (format === 'excel') {
    exportExcel(report, res);
  } else {
    exportPdf(report, res);
  }
});

function exportPdf(report: Awaited<ReturnType<typeof getReportById>>, res: any): void {
  if (!report) return;

  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="compliance-report-${report.period}.pdf"`);

  doc.pipe(res);

  doc.fontSize(24).fillColor('#0F172A').text('安全合规态势报告', { align: 'center' });
  doc.moveDown();
  doc.fontSize(14).fillColor('#64748B').text(`报告周期: ${report.period}`, { align: 'center' });
  doc.moveDown(2);

  doc.fontSize(16).fillColor('#0F172A').text('一、合规概览');
  doc.moveDown();
  
  const complianceColor = report.complianceRate >= 90 ? '#10B981' : report.complianceRate >= 70 ? '#F59E0B' : '#DC2626';
  doc.fontSize(12).fillColor('#334155').text(`合规率: `);
  doc.fontSize(12).fillColor(complianceColor).text(`${report.complianceRate.toFixed(1)}%`, { continued: false });
  doc.fontSize(12).fillColor('#334155').text(`资产总数: ${report.totalAssets}`);
  doc.text(`合规资产: ${report.compliantAssets}`);
  doc.text(`平均修复时长: ${report.avgResolutionTime} 小时`);
  doc.moveDown();

  doc.fontSize(16).fillColor('#0F172A').text('二、未修复项统计');
  doc.moveDown();
  doc.fontSize(12).fillColor('#DC2626').text(`高危: ${report.openTickets.high} 项`);
  doc.fillColor('#F59E0B').text(`中危: ${report.openTickets.medium} 项`);
  doc.fillColor('#0EA5E9').text(`低危: ${report.openTickets.low} 项`);
  doc.moveDown();

  doc.fontSize(16).fillColor('#0F172A').text('三、说明');
  doc.moveDown();
  doc.fontSize(10).fillColor('#64748B').text('本报告由安全合规管理系统自动生成，数据来自系统扫描结果。');
  doc.text(`生成时间: ${new Date().toLocaleString('zh-CN')}`);

  doc.end();
}

async function exportExcel(report: Awaited<ReturnType<typeof getReportById>>, res: any): Promise<void> {
  if (!report) return;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = '安全合规管理系统';
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet('合规报告');

  worksheet.columns = [
    { header: '指标', key: 'metric', width: 30 },
    { header: '数值', key: 'value', width: 20 },
  ];

  worksheet.addRow({ metric: '报告周期', value: report.period });
  worksheet.addRow({ metric: '合规率', value: `${report.complianceRate.toFixed(1)}%` });
  worksheet.addRow({ metric: '资产总数', value: report.totalAssets });
  worksheet.addRow({ metric: '合规资产', value: report.compliantAssets });
  worksheet.addRow({ metric: '平均修复时长', value: `${report.avgResolutionTime} 小时` });
  worksheet.addRow({ metric: '高危未修复', value: report.openTickets.high });
  worksheet.addRow({ metric: '中危未修复', value: report.openTickets.medium });
  worksheet.addRow({ metric: '低危未修复', value: report.openTickets.low });

  worksheet.getRow(1).font = { bold: true, size: 14 };
  worksheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  worksheet.getRow(1).font = { bold: true, size: 14, color: { argb: 'FFFFFFFF' } };

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="compliance-report-${report.period}.xlsx"`);

  await workbook.xlsx.write(res);
  res.end();
}

export default router;
