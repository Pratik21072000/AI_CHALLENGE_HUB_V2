import React, { createContext, useContext, useState, useEffect } from 'react';

const AuditLogContext = createContext(undefined);

export function AuditLogProvider({ children }) {
  const [auditLogs, setAuditLogs] = useState([]);

  // Load audit logs from MSSQL database
  useEffect(() => {
    const loadAuditLogs = async () => {
      try {
        console.log('🔄 Loading audit logs from MSSQL database...');
        const response = await fetch('/api/mssql/audit-logs');
        if (response.ok) {
          const data = await response.json();
          setAuditLogs(data);
          console.log('✅ Loaded audit logs from MSSQL:', data.length, 'records');
        } else {
          console.error('❌ Failed to load audit logs from MSSQL:', response.status);
          setAuditLogs([]);
        }
      } catch (error) {
        console.error('❌ Error loading audit logs from MSSQL:', error);
        setAuditLogs([]);
      }
    };

    loadAuditLogs();
  }, []);

  const addAuditLog = async (logEntry) => {
    try {
      console.log('🔄 Adding audit log to MSSQL database...');
      const response = await fetch('/api/mssql/audit-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          challengeId: logEntry.challengeId,
          challengeTitle: logEntry.challengeTitle,
          employeeName: logEntry.employeeName,
          employeeUsername: logEntry.employeeUsername,
          action: logEntry.action,
          reviewerName: logEntry.reviewerName,
          reviewerUsername: logEntry.reviewerUsername,
          comments: logEntry.comments,
          reason: logEntry.reason,
          pointsAwarded: logEntry.pointsAwarded
        })
      });

      if (response.ok) {
        const newLog = await response.json();
        setAuditLogs(prev => [...prev, newLog]);
        console.log('✅ Audit log added to MSSQL:', newLog);
        return newLog;
      } else {
        const error = await response.json();
        console.error('❌ Failed to add audit log to MSSQL:', error);
        return null;
      }
    } catch (error) {
      console.error('❌ Error adding audit log to MSSQL:', error);
      return null;
    }
  };

  const getAuditLogsForChallenge = (challengeId) => {
    return auditLogs.filter(log => log.challenge_id === challengeId);
  };

  const getAllAuditLogs = () => {
    return auditLogs;
  };

  const getAuditLogsByEmployee = (employeeName) => {
    return auditLogs.filter(log => 
      log.employee_name === employeeName || log.employee_username === employeeName
    );
  };

  const refreshAuditLogs = async () => {
    try {
      console.log('🔄 Refreshing audit logs from MSSQL database...');
      const response = await fetch('/api/mssql/audit-logs');
      if (response.ok) {
        const data = await response.json();
        setAuditLogs(data);
        console.log('✅ Refreshed audit logs from MSSQL:', data.length, 'records');
      } else {
        console.error('❌ Failed to refresh audit logs from MSSQL');
      }
    } catch (error) {
      console.error('❌ Error refreshing audit logs from MSSQL:', error);
    }
  };

  const value = {
    auditLogs,
    addAuditLog,
    getAuditLogsForChallenge,
    getAllAuditLogs,
    getAuditLogsByEmployee,
    refreshAuditLogs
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
