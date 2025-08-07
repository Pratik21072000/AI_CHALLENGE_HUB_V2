import React, { createContext, useContext, useState, useEffect } from 'react';

const AuditLogContext = createContext(undefined);

export function AuditLogProvider({ children }) {
  const [auditLogs, setAuditLogs] = useState([]);

  // Load audit logs from localStorage on mount
  useEffect(() => {
    const loadAuditLogs = () => {
      try {
        const stored = localStorage.getItem('challengeHub_auditLogs');
        if (stored) {
          const parsed = JSON.parse(stored);
          setAuditLogs(parsed);
          console.log('✅ Loaded audit logs from localStorage:', parsed.length, 'records');
        }
      } catch (error) {
        console.error('❌ Error loading audit logs:', error);
      }
    };

    loadAuditLogs();
  }, []);

  // Save audit logs to localStorage whenever they change
  useEffect(() => {
    if (auditLogs.length >= 0) {
      localStorage.setItem('challengeHub_auditLogs', JSON.stringify(auditLogs));
    }
  }, [auditLogs]);

  const addAuditLog = (logEntry) => {
    const newLog = {
      id: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      ...logEntry,
      timestamp: new Date().toISOString()
    };

    setAuditLogs(prev => [...prev, newLog]);
    console.log('✅ Audit log added:', newLog);
    return newLog;
  };

  const getAuditLogsForChallenge = (challengeId) => {
    return auditLogs.filter(log => log.challengeId === challengeId);
  };

  const getAllAuditLogs = () => {
    return auditLogs;
  };

  const getAuditLogsByEmployee = (employeeName) => {
    return auditLogs.filter(log => 
      log.employeeName === employeeName || log.targetUsername === employeeName
    );
  };

  const value = {
    auditLogs,
    addAuditLog,
    getAuditLogsForChallenge,
    getAllAuditLogs,
    getAuditLogsByEmployee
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
