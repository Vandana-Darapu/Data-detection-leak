import React, { useState, useEffect, useCallback } from 'react';
import { User, SecurityFile, AuditLog, ThreatAnalysis } from './types';
import { Vault } from './components/Vault';
import { RealTimeMonitor } from './components/RealTimeMonitor';
import { ResearchInsights } from './components/ResearchInsights';
import { LoginPage } from './components/LoginPage';
import { GeminiSecurityAuditor } from './services/geminiService';
import api from './services/api';
import { io, Socket } from 'socket.io-client';



const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<'vault' | 'monitor' | 'research'>('vault');

  // States mapped to real backend data
  const [files, setFiles] = useState<SecurityFile[]>([]);
  const [realLogs, setRealLogs] = useState<AuditLog[]>([]);

  const [threatReport, setThreatReport] = useState<ThreatAnalysis | null>(null);

  // Use only real backend data for presentation
  const combinedLogs = [...realLogs].sort((a, b) =>
    new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  const fetchVaultData = async () => {
    try {
      const { data: latestFiles } = await api.get('/files');
      // map backend names to frontend types
      const mappedFiles: SecurityFile[] = latestFiles.map((f: any) => ({
        id: f.id,
        name: f.originalName,
        size: f.size,
        type: f.mimeType,
        encryptedAt: f.uploadedAt,
        owner: f.ownerId || 'System',
        watermarkId: f.fileId,
        status: f.dlpStatus === 'Quarantined' ? 'Quarantined' : 'Secured',
        dlpStatus: f.dlpStatus || 'Clean'
      }));
      setFiles(mappedFiles);

      const { data: auditLogs } = await api.get('/leaks/logs');
      const mappedLogs: AuditLog[] = auditLogs.map((l: any) => ({
        id: l.id,
        timestamp: l.timestamp,
        userId: l.userId,
        userName: l.userName || l.userId,
        role: l.role || 'Unknown',
        action: l.action,
        fileName: l.fileName || 'Asset Interaction',
        fileId: l.fileId,
        location: 'Cloud Core Access',
        ip: l.ip || 'Remote Secure IP',
        riskScore: l.action === 'UPLOAD' ? 0 : 5,
        details: `${l.action} logged definitively in Firestore Database.`,
        responseAction: 'Allow'
      }));
      setRealLogs(mappedLogs.slice(0, 100)); // limit 100
    } catch (error) {
      console.error("Secure data pipe disconnected.", error);
    }
  };

  const performAnalysis = useCallback(async () => {
    const report = await GeminiSecurityAuditor.analyzeThreats(combinedLogs.slice(0, 15));
    setThreatReport(report);
  }, [combinedLogs]);

  // Initial Check (Since passwordless doesn't have a checkToken route, we just rely on login forcing state)
  useEffect(() => {
    // If we have a user, start syncing real data
    let socket: Socket | null = null;

    if (user) {
      fetchVaultData();

      // Setup WebSockets (gracefully — Vercel serverless won't support this)
      try {
        socket = io({ path: '/socket.io', timeout: 5000, reconnectionAttempts: 2 });
        socket.on('connect_error', () => {
          // Silent fail on Vercel — no persistent WebSocket server
          if (socket) socket.disconnect();
        });
        socket.on('files-updated', () => {
          fetchVaultData();
        });
        socket.on('file-deleted', ({ fileId }: { fileId: string }) => {
          setFiles(prev => prev.filter(f => f.id !== fileId));
        });
      } catch (e) {
        // WebSocket not available in this environment
        console.warn('WebSocket unavailable, using polling fallback.');
      }
    }

    return () => {
      if (socket) socket.disconnect();
    };
  }, [user]);

  useEffect(() => {
    if (user && combinedLogs.length > 0) {
      performAnalysis();
    }
  }, [files.length, user]);

  const handleLogin = (authenticatedUser: User, token: string) => {
    // Save to generic headers
    localStorage.setItem('gitam-session-token', token);
    setUser(authenticatedUser);

    // Fetch all logs to ensure we have the most accurate snapshot
    fetchVaultData();
  };

  const handleLogout = () => {
    localStorage.removeItem('gitam-session-token');
    setUser(null);
  };

  const handleFileUpload = (newFile: SecurityFile) => {
    // The Vault already pushed it to the DB. Refresh to sync!
    fetchVaultData();
  };

  const handleFileDelete = (fileId: string) => {
    // Immediately remove from local state for instant UI feedback
    setFiles(prev => prev.filter(f => f.id !== fileId));
    // Then re-fetch to ensure server is in sync
    setTimeout(() => fetchVaultData(), 500);
  };

  const handleFileDownload = (file: SecurityFile, reason: string, isOriginal: boolean) => {
    // Vault handled the API buffer stream.
    // Refresh to get the generic DB log reflecting the new download instance
    setTimeout(() => {
      fetchVaultData();
    }, 1000);
  };

  if (!user) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-950 text-gray-100 font-sans selection:bg-rose-500/30 animate-in fade-in duration-1000">
      {/* Sidebar */}
      <aside className="w-full md:w-80 bg-slate-900 border-r border-rose-900/20 flex flex-col sticky top-0 h-screen z-40">
        <div className="p-8 flex items-center space-x-4">
          <div className="bg-gradient-to-br from-rose-800 to-rose-600 p-3 rounded-2xl shadow-lg shadow-rose-900/40">
            <i className="fas fa-university text-2xl text-white"></i>
          </div>
          <div className="flex flex-col">
            <span className="text-2xl font-black tracking-tighter text-white">GITAM</span>
            <span className="text-[10px] text-rose-400 font-bold uppercase tracking-widest">Secure Academic Portal</span>
          </div>
        </div>

        <nav className="flex-1 px-6 py-4 space-y-2">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4 px-4">University Core</p>

          <button
            onClick={() => setActiveTab('vault')}
            className={`w-full flex items-center space-x-4 px-5 py-4 rounded-2xl transition-all duration-300 group ${activeTab === 'vault' ? 'bg-rose-800 shadow-xl shadow-rose-950 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
          >
            <i className={`fas fa-folder-closed transition-transform duration-300 ${activeTab === 'vault' ? 'scale-110' : 'group-hover:scale-110'}`}></i>
            <span className="font-semibold text-sm">Academic Vault</span>
          </button>
          <button
            onClick={() => setActiveTab('monitor')}
            className={`w-full flex items-center space-x-4 px-5 py-4 rounded-2xl transition-all duration-300 group ${activeTab === 'monitor' ? 'bg-rose-800 shadow-xl shadow-rose-950 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
          >
            <i className={`fas fa-microchip transition-transform duration-300 ${activeTab === 'monitor' ? 'scale-110' : 'group-hover:scale-110'}`}></i>
            <span className="font-semibold text-sm">G-SOC Pulse</span>
          </button>
          <button
            onClick={() => setActiveTab('research')}
            className={`w-full flex items-center space-x-4 px-5 py-4 rounded-2xl transition-all duration-300 group ${activeTab === 'research' ? 'bg-rose-800 shadow-xl shadow-rose-950 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
          >
            <i className={`fas fa-atom transition-transform duration-300 ${activeTab === 'research' ? 'scale-110' : 'group-hover:scale-110'}`}></i>
            <span className="font-semibold text-sm">IP & Compliance</span>
          </button>
        </nav>

        <div className="p-6">
          <div className="bg-slate-800 border border-slate-700 p-4 rounded-2xl flex items-center shadow-inner relative group/user">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-rose-500/20 to-rose-400/10 flex items-center justify-center mr-4 border border-rose-500/20">
              <i className="fas fa-user-shield text-rose-400 text-xl"></i>
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-bold truncate text-white uppercase tracking-tight">{user.email}</p>
              <p className="text-[10px] text-slate-500 font-bold truncate tracking-widest">{user.role?.toUpperCase()}</p>
            </div>
            <div className="absolute -top-10 left-0 right-0 text-center opacity-0 group-hover/user:opacity-100 transition-opacity duration-300 pointer-events-none">
              <span className="bg-rose-900 text-white text-[8px] font-black px-2 py-1 rounded uppercase tracking-widest">Presenter & Manager</span>
            </div>
          </div>
          <div className="mt-4 text-center">
            <p className="text-[9px] text-slate-600 font-black uppercase tracking-[0.2em]">Authenticated Session</p>
            <button
              onClick={handleLogout}
              className="text-[10px] text-rose-500 hover:text-rose-400 font-black tracking-wider mt-1 transition-colors flex items-center justify-center w-full group/logout"
            >
              <i className="fas fa-power-off mr-2 text-[8px] group-hover/logout:scale-125 transition-transform"></i>
              TERMINATE_SESSION
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-6 md:p-12 bg-slate-950">
        <header className="flex flex-col md:flex-row md:items-center justify-between mb-12 gap-8">
          <div>
            <div className="flex items-center space-x-2 text-rose-400 mb-2">
              <i className="fas fa-shield-halved text-xs"></i>
              <span className="text-[10px] font-black uppercase tracking-[0.2em]">Institutional Security Core</span>
            </div>
            <h1 className="text-4xl font-black text-white tracking-tight">
              {activeTab === 'vault' ? 'GITAM Academic Vault' :
                activeTab === 'monitor' ? 'Real-time G-SOC Intelligence' : 'IP Compliance & Research'}
            </h1>
            <p className="text-slate-400 mt-2 text-sm max-w-xl">Advanced multi-layered protection managed by {user.email || user.name} for GITAM University's infrastructure.</p>
          </div>

          <div className="flex items-center space-x-6">
            <div className="text-right hidden sm:block">
              <div className="flex items-center justify-end space-x-2">
                <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">System Health</p>
              </div>
              <p className="text-xl font-black text-white">OPTIMIZED</p>
            </div>
            <div className="h-12 w-px bg-slate-800"></div>

            <div className="flex items-center space-x-4">
              <button
                onClick={handleLogout}
                className="group relative flex items-center space-x-3 bg-rose-900/10 hover:bg-rose-900/20 border border-rose-900/30 px-6 py-3 rounded-2xl transition-all duration-300 overflow-hidden active:scale-95"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-rose-600/0 via-rose-600/5 to-rose-600/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700"></div>
                <i className="fas fa-sign-out-alt text-rose-500 group-hover:rotate-12 transition-transform"></i>
                <span className="text-[10px] font-black text-rose-500 uppercase tracking-[0.2em]">Logout</span>
              </button>
            </div>
          </div>
        </header>

        <div className="animate-in fade-in slide-in-from-bottom-6 duration-1000">

          {activeTab === 'vault' && (
            <Vault
              files={files}
              currentUser={user}
              logs={combinedLogs}
              onFileUpload={handleFileUpload}
              onFileDelete={handleFileDelete}
              onDownload={handleFileDownload}
            />
          )}
          {activeTab === 'monitor' && <RealTimeMonitor logs={combinedLogs} files={files} />}
          {activeTab === 'research' && <ResearchInsights files={files} />}
        </div>
      </main>
    </div>
  );
};

export default App;