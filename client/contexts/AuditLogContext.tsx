import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface AuditLogEntry {
  id: string;
  challengeId: string;
  challengeTitle: string;
  employeeName: string;
  employeeUsername: string;
  action: 'Approved' | 'Denied' | 'Rework';
  reviewerName: string;
  reviewerUsername: string;
  timestamp: string;
  comments?: string;
  reason?: string; // For Denied/Rework actions
  pointsAwarded?: number; // For Approved actions
}

interface AuditLogContextType {
  auditLogs: AuditLogEntry[];
  addAuditLog: (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => void;
  getAuditLogsForChallenge: (challengeId: string) => AuditLogEntry[];
  getAuditLogsForEmployee: (employeeUsername: string) => AuditLogEntry[];
  getAllAuditLogs: () => AuditLogEntry[];
  clearAuditLogs: () => void;
}

const AuditLogContext = createContext<AuditLogContextType | undefined>(undefined);

interface AuditLogProviderProps {
  children: ReactNode;
}

export function AuditLogProvider({ children }: AuditLogProviderProps) {
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  // Listen for challenge deletion events to clean up audit logs
  useEffect(() => {
    const handleChallengeDeleted = (event: CustomEvent) => {
      const { challengeId } = event.detail;
      console.log(`🧹 Cleaning up audit logs for deleted challenge: ${challengeId}`);

      setAuditLogs(prev => {
        const filtered = prev.filter(log => log.challengeId !== challengeId);
        localStorage.setItem('challengeHub_auditLogs', JSON.stringify(filtered));
        return filtered;
      });
    };

    window.addEventListener('challengeHub:challengeDeleted', handleChallengeDeleted as EventListener);
    return () => window.removeEventListener('challengeHub:challengeDeleted', handleChallengeDeleted as EventListener);
  }, []);

  // Load audit logs from localStorage on mount
  useEffect(() => {
    const storedLogs = localStorage.getItem('challengeHub_auditLogs');
    if (storedLogs) {
      try {
        const parsedLogs = JSON.parse(storedLogs);
        setAuditLogs(parsedLogs);
        console.log('✅ Loaded audit logs from localStorage:', parsedLogs.length, 'entries');
      } catch (error) {
        console.error('❌ Error parsing stored audit logs:', error);
      }
    }
  }, []);

  // Save audit logs to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('challengeHub_auditLogs', JSON.stringify(auditLogs));
    console.log('💾 Saved audit logs to localStorage:', auditLogs.length, 'entries');
  }, [auditLogs]);

  const addAuditLog = (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => {
    const newEntry: AuditLogEntry = {
      ...entry,
      id: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString(),
    };

    setAuditLogs(prev => [newEntry, ...prev]); // Add to beginning for latest-first order
    
    console.log('📝 Added audit log entry:', {
      action: newEntry.action,
      challenge: newEntry.challengeTitle,
      employee: newEntry.employeeName,
      reviewer: newEntry.reviewerName
    });
  };

  const getAuditLogsForChallenge = (challengeId: string): AuditLogEntry[] => {
    return auditLogs.filter(log => log.challengeId === challengeId);
  };

  const getAuditLogsForEmployee = (employeeUsername: string): AuditLogEntry[] => {
    return auditLogs.filter(log => log.employeeUsername === employeeUsername);
  };

  const getAllAuditLogs = (): AuditLogEntry[] => {
    return auditLogs;
  };

  const clearAuditLogs = () => {
    setAuditLogs([]);
    localStorage.removeItem('challengeHub_auditLogs');
    console.log('🗑️ Cleared all audit logs');
  };

  const value: AuditLogContextType = {
    auditLogs,
    addAuditLog,
    getAuditLogsForChallenge,
    getAuditLogsForEmployee,
    getAllAuditLogs,
    clearAuditLogs
  };

  return (
    <AuditLogContext.Provider value={value}>
      {children}
    </AuditLogContext.Provider>
  );
}

export function useAuditLog() {
  const context = useContext(AuditLogContext);
  if (context === undefined) {
    throw new Error('useAuditLog must be used within an AuditLogProvider');
  }
  return context;
}
