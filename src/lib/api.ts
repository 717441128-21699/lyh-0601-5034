import type { 
  User, 
  Asset, 
  Benchmark, 
  ScanTask, 
  Ticket, 
  Report, 
  OperationLog,
  DashboardStats,
  LoginRequest,
  LoginResponse,
  ApiResponse
} from '../../shared/types';

const API_BASE = '/api';

function getToken(): string | null {
  return localStorage.getItem('token');
}

function setToken(token: string): void {
  localStorage.setItem('token', token);
}

function removeToken(): void {
  localStorage.removeItem('token');
}

async function request<T>(
  url: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers,
  });

  const data = await response.json();
  return data;
}

export const authApi = {
  login: async (data: LoginRequest): Promise<ApiResponse<LoginResponse>> => {
    return request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  
  logout: async (): Promise<ApiResponse<null>> => {
    removeToken();
    return request<null>('/auth/logout', {
      method: 'POST',
    });
  },
  
  getCurrentUser: async (): Promise<ApiResponse<User>> => {
    return request<User>('/auth/me');
  },
};

export const assetApi = {
  list: async (filters?: {
    type?: string;
    departmentId?: number;
    status?: string;
    search?: string;
  }): Promise<ApiResponse<Asset[]>> => {
    const params = new URLSearchParams();
    if (filters?.type) params.append('type', filters.type);
    if (filters?.departmentId) params.append('departmentId', filters.departmentId.toString());
    if (filters?.status) params.append('status', filters.status);
    if (filters?.search) params.append('search', filters.search);
    
    const queryString = params.toString();
    return request<Asset[]>(`/assets${queryString ? `?${queryString}` : ''}`);
  },
  
  get: async (id: number): Promise<ApiResponse<Asset>> => {
    return request<Asset>(`/assets/${id}`);
  },
  
  create: async (data: Partial<Asset>): Promise<ApiResponse<Asset>> => {
    return request<Asset>('/assets', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  
  update: async (id: number, data: Partial<Asset>): Promise<ApiResponse<Asset>> => {
    return request<Asset>(`/assets/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
  
  delete: async (id: number): Promise<ApiResponse<null>> => {
    return request<null>(`/assets/${id}`, {
      method: 'DELETE',
    });
  },
};

export const scanApi = {
  list: async (): Promise<ApiResponse<ScanTask[]>> => {
    return request<ScanTask[]>('/scans');
  },
  
  get: async (id: number): Promise<ApiResponse<ScanTask>> => {
    return request<ScanTask>(`/scans/${id}`);
  },
  
  getResults: async (id: number, filters?: {
    isCompliant?: boolean;
    severity?: string;
  }): Promise<ApiResponse<any[]>> => {
    const params = new URLSearchParams();
    if (filters?.isCompliant !== undefined) params.append('isCompliant', filters.isCompliant.toString());
    if (filters?.severity) params.append('severity', filters.severity);
    
    const queryString = params.toString();
    return request<any[]>(`/scans/${id}/results${queryString ? `?${queryString}` : ''}`);
  },
  
  create: async (data: { name: string; assetIds: number[] }): Promise<ApiResponse<ScanTask>> => {
    return request<ScanTask>('/scans', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  
  run: async (id: number): Promise<ApiResponse<null>> => {
    return request<null>(`/scans/${id}/run`, {
      method: 'POST',
    });
  },
  
  createTickets: async (id: number): Promise<ApiResponse<number[]>> => {
    return request<number[]>(`/scans/${id}/tickets`, {
      method: 'POST',
    });
  },
};

export const ticketApi = {
  list: async (filters?: {
    status?: string;
    severity?: string;
    assigneeId?: number;
    assetId?: number;
    escalatedTo?: number;
    search?: string;
  }): Promise<ApiResponse<Ticket[]>> => {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    if (filters?.severity) params.append('severity', filters.severity);
    if (filters?.assigneeId) params.append('assigneeId', filters.assigneeId.toString());
    if (filters?.assetId) params.append('assetId', filters.assetId.toString());
    if (filters?.escalatedTo) params.append('escalatedTo', filters.escalatedTo.toString());
    if (filters?.search) params.append('search', filters.search);
    
    const queryString = params.toString();
    return request<Ticket[]>(`/tickets${queryString ? `?${queryString}` : ''}`);
  },
  
  get: async (id: number): Promise<ApiResponse<Ticket>> => {
    return request<Ticket>(`/tickets/${id}`);
  },
  
  getHistory: async (id: number): Promise<ApiResponse<any[]>> => {
    return request<any[]>(`/tickets/${id}/history`);
  },
  
  assign: async (id: number, assigneeId: number): Promise<ApiResponse<null>> => {
    return request<null>(`/tickets/${id}/assign`, {
      method: 'POST',
      body: JSON.stringify({ assigneeId }),
    });
  },
  
  submit: async (id: number, resolution: string): Promise<ApiResponse<null>> => {
    return request<null>(`/tickets/${id}/submit`, {
      method: 'POST',
      body: JSON.stringify({ resolution }),
    });
  },
  
  recheck: async (id: number): Promise<ApiResponse<{ isCompliant: boolean }>> => {
    return request<{ isCompliant: boolean }>(`/tickets/${id}/recheck`, {
      method: 'POST',
    });
  },
  
  escalate: async (id: number): Promise<ApiResponse<null>> => {
    return request<null>(`/tickets/${id}/escalate`, {
      method: 'POST',
    });
  },
  
  close: async (id: number, resolution: string): Promise<ApiResponse<null>> => {
    return request<null>(`/tickets/${id}/close`, {
      method: 'POST',
      body: JSON.stringify({ resolution }),
    });
  },
};

export const benchmarkApi = {
  list: async (filters?: {
    category?: string;
    severity?: string;
    search?: string;
  }): Promise<ApiResponse<Benchmark[]>> => {
    const params = new URLSearchParams();
    if (filters?.category) params.append('category', filters.category);
    if (filters?.severity) params.append('severity', filters.severity);
    if (filters?.search) params.append('search', filters.search);
    
    const queryString = params.toString();
    return request<Benchmark[]>(`/benchmarks${queryString ? `?${queryString}` : ''}`);
  },
  
  get: async (id: number): Promise<ApiResponse<Benchmark>> => {
    return request<Benchmark>(`/benchmarks/${id}`);
  },
  
  create: async (data: Partial<Benchmark>): Promise<ApiResponse<Benchmark>> => {
    return request<Benchmark>('/benchmarks', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  
  update: async (id: number, data: Partial<Benchmark>): Promise<ApiResponse<Benchmark>> => {
    return request<Benchmark>(`/benchmarks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
  
  delete: async (id: number): Promise<ApiResponse<null>> => {
    return request<null>(`/benchmarks/${id}`, {
      method: 'DELETE',
    });
  },
  
  importCsv: async (file: File): Promise<ApiResponse<{
    imported: number;
    updated: number;
    errors: string[];
    affectedAssets: number[];
  }>> => {
    const formData = new FormData();
    formData.append('file', file);
    
    const token = getToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    const response = await fetch(`${API_BASE}/benchmarks/import`, {
      method: 'POST',
      headers,
      body: formData,
    });
    
    return response.json();
  },
};

export const reportApi = {
  getDashboard: async (): Promise<ApiResponse<DashboardStats>> => {
    return request<DashboardStats>('/reports/dashboard');
  },
  
  list: async (type?: string): Promise<ApiResponse<Report[]>> => {
    const queryString = type ? `?type=${type}` : '';
    return request<Report[]>(`/reports${queryString}`);
  },
  
  get: async (id: number): Promise<ApiResponse<Report>> => {
    return request<Report>(`/reports/${id}`);
  },
  
  generate: async (type: string): Promise<ApiResponse<Report>> => {
    return request<Report>('/reports/generate', {
      method: 'POST',
      body: JSON.stringify({ type }),
    });
  },
  
  exportPdf: async (id: number): Promise<Blob> => {
    const token = getToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    const response = await fetch(`${API_BASE}/reports/${id}/pdf`, {
      headers,
    });
    
    return response.blob();
  },
  
  exportExcel: async (id: number): Promise<Blob> => {
    const token = getToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    const response = await fetch(`${API_BASE}/reports/${id}/excel`, {
      headers,
    });
    
    return response.blob();
  },
};

export const logApi = {
  list: async (filters?: {
    userId?: number;
    action?: string;
    resourceType?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<ApiResponse<OperationLog[]>> => {
    const params = new URLSearchParams();
    if (filters?.userId) params.append('userId', filters.userId.toString());
    if (filters?.action) params.append('action', filters.action);
    if (filters?.resourceType) params.append('resourceType', filters.resourceType);
    if (filters?.startDate) params.append('startDate', filters.startDate);
    if (filters?.endDate) params.append('endDate', filters.endDate);
    
    const queryString = params.toString();
    return request<OperationLog[]>(`/logs${queryString ? `?${queryString}` : ''}`);
  },
  
  getNotificationConfigs: async (): Promise<ApiResponse<any[]>> => {
    return request<any[]>('/logs/notifications');
  },
  
  updateNotificationConfig: async (id: number, data: any): Promise<ApiResponse<any>> => {
    return request<any>(`/logs/notifications/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
  
  testNotification: async (configId: number): Promise<ApiResponse<{ success: boolean }>> => {
    return request<{ success: boolean }>(`/logs/notifications/${configId}/test`, {
      method: 'POST',
    });
  },
};

export { getToken, setToken, removeToken };
