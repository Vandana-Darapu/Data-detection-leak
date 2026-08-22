
export interface User {
  id: string;
  name: string;
  role: 'Professor' | 'Admin' | 'Researcher' | 'Viewer';
  department: string;
  canDownloadOriginal?: boolean;
}

export interface SecurityFile {
  id: string;
  name: string;
  type: string;
  size: number;
  encryptedAt: string;
  owner: string;
  status: 'Encrypted' | 'Accessed' | 'Leaked_Alert' | 'Quarantined';
  watermarkId: string;
  dlpStatus: 'Clean' | 'Sensitive_Data_Detected' | 'Policy_Violation';
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  action: string;
  fileId?: string;
  fileName?: string;
  location: string;
  ip: string;
  riskScore: number;
  details: string;
  role?: string;
  responseAction?: 'Allow' | 'Block' | 'Quarantine' | 'Alert';
}

export interface ThreatAnalysis {
  riskLevel: 'Low' | 'Medium' | 'High' | 'Critical';
  summary: string;
  recommendations: string[];
  automatedResponses: string[];
}

export interface ResearchFinding {
  id: string;
  title: string;
  severity: 'High' | 'Medium' | 'Low';
  description: string;
  date: string;
}

export interface DownloadRequest {
  id: string;
  fileId: string;
  fileName: string;
  userId: string;
  userEmail: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  requestedAt: string;
  reviewedAt?: string;
}
