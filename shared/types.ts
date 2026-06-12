export type UserRole = 'admin' | 'engineer' | 'manager' | 'auditor';

export type Severity = 'high' | 'medium' | 'low';

export type TicketStatus = 'pending' | 'processing' | 'rechecking' | 'closed' | 'rejected';

export type ScanStatus = 'pending' | 'running' | 'completed' | 'failed';

export type AssetType = 'server' | 'application';

export type AssetStatus = 'active' | 'inactive';

export type ReportType = 'daily' | 'custom';

export interface User {
  id: number;
  username: string;
  name: string;
  role: UserRole;
  departmentId?: number;
  department?: string;
  email?: string;
  phone?: string;
  createdAt: string;
}

export interface Department {
  id: number;
  name: string;
  managerId?: number;
  manager?: string;
  createdAt: string;
}

export interface Asset {
  id: number;
  name: string;
  type: AssetType;
  ip: string;
  os?: string;
  departmentId: number;
  department?: string;
  departmentName?: string;
  ownerId: number;
  owner?: string;
  groupName?: string;
  status: AssetStatus;
  lastScanAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Benchmark {
  id: number;
  code: string;
  category: string;
  name: string;
  description?: string;
  expectedValue: string;
  severity: Severity;
  version: string;
  createdAt: string;
  updatedAt: string;
}

export interface ScanTask {
  id: number;
  name: string;
  type: 'manual' | 'scheduled';
  status: ScanStatus;
  assetIds: number[];
  startedAt?: string;
  completedAt?: string;
  resultCount?: {
    total: number;
    compliant: number;
    high: number;
    medium: number;
    low: number;
  };
  createdAt: string;
}

export interface ScanResult {
  id: number;
  scanTaskId: number;
  assetId: number;
  assetName?: string;
  benchmarkId: number;
  benchmark?: Benchmark;
  actualValue?: string;
  isCompliant: boolean;
  deviationDetails?: string;
  createdAt: string;
}

export interface Ticket {
  id: number;
  title: string;
  description?: string;
  severity: Severity;
  priority: number;
  status: TicketStatus;
  assetId: number;
  assetName?: string;
  benchmarkId: number;
  benchmark?: Benchmark;
  scanResultId?: number;
  assigneeId: number;
  assignee?: string;
  escalatedTo?: number;
  escalatedToName?: string;
  deadline: string;
  resolution?: string;
  recheckCount: number;
  createdAt: string;
  updatedAt: string;
  closedAt?: string;
}

export interface TicketHistory {
  id: number;
  ticketId: number;
  action: string;
  userId: number;
  userName?: string;
  comment?: string;
  createdAt: string;
}

export interface Report {
  id: number;
  type: ReportType;
  period: string;
  complianceRate: number;
  totalAssets: number;
  compliantAssets: number;
  openTickets: { high: number; medium: number; low: number };
  avgResolutionTime: number;
  statistics: string;
  createdAt: string;
  createdBy: number;
  createdByName?: string;
}

export interface OperationLog {
  id: number;
  userId?: number;
  userName?: string;
  action: string;
  resourceType?: string;
  resourceId?: number;
  details?: string;
  ip?: string;
  createdAt: string;
}

export interface NotificationConfig {
  id: number;
  type: string;
  enabled: boolean;
  webhookUrl?: string;
  emailList?: string;
  smtpHost?: string;
  smtpPort?: number;
  smtpUser?: string;
  smtpPassword?: string;
  emailRecipients?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface DashboardStats {
  complianceRate: number;
  totalAssets: number;
  openTickets: { high: number; medium: number; low: number };
  avgResolutionTime: number;
  recentScans: ScanTask[];
  urgentTickets: Ticket[];
  complianceTrend: { date: string; rate: number }[];
  severityDistribution: { name: string; value: number }[];
}

export interface BenchmarkImportResult {
  success: boolean;
  total: number;
  valid: number;
  invalid: number;
  errors: string[];
  affectedAssets: number[];
}

export interface TicketResolveRequest {
  resolution: string;
}

export interface TicketRecheckRequest {
  comment?: string;
}
