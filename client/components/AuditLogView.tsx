import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Search, Calendar, User, FileText } from 'lucide-react';
import { useAuditLog, AuditLogEntry } from '@/contexts/AuditLogContext';

export default function AuditLogView() {
  const { getAllAuditLogs } = useAuditLog();
  const [searchQuery, setSearchQuery] = useState('');
  const [challengeFilter, setChallengeFilter] = useState('');
  const [employeeFilter, setEmployeeFilter] = useState('');

  const auditLogs = getAllAuditLogs();

  // Filter logs based on search criteria
  const filteredLogs = useMemo(() => {
    return auditLogs.filter(log => {
      const matchesSearch = searchQuery === '' || 
        log.challengeTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.employeeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.reviewerName.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesChallenge = challengeFilter === '' || 
        log.challengeTitle.toLowerCase().includes(challengeFilter.toLowerCase());

      const matchesEmployee = employeeFilter === '' || 
        log.employeeName.toLowerCase().includes(employeeFilter.toLowerCase());

      return matchesSearch && matchesChallenge && matchesEmployee;
    });
  }, [auditLogs, searchQuery, challengeFilter, employeeFilter]);

  // Get unique values for filter options
  const uniqueChallenges = useMemo(() => {
    return [...new Set(auditLogs.map(log => log.challengeTitle))].sort();
  }, [auditLogs]);

  const uniqueEmployees = useMemo(() => {
    return [...new Set(auditLogs.map(log => log.employeeName))].sort();
  }, [auditLogs]);

  const getActionBadge = (action: AuditLogEntry['action']) => {
    const variants = {
      Approved: 'bg-green-100 text-green-800 border-green-200',
      Denied: 'bg-red-100 text-red-800 border-red-200',
      Rework: 'bg-orange-100 text-orange-800 border-orange-200'
    };

    return (
      <Badge className={`${variants[action]} border`}>
        {action}
      </Badge>
    );
  };

  const formatDateTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return {
      date: date.toLocaleDateString(),
      time: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Audit Log</h2>
          <p className="text-gray-600 mt-1">Review history and decision tracking</p>
        </div>
        <div className="text-sm text-gray-500">
          {filteredLogs.length} of {auditLogs.length} entries
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* General Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search all fields..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Challenge Filter */}
            <div>
              <Input
                placeholder="Filter by challenge..."
                value={challengeFilter}
                onChange={(e) => setChallengeFilter(e.target.value)}
                list="challenges"
              />
              <datalist id="challenges">
                {uniqueChallenges.map(challenge => (
                  <option key={challenge} value={challenge} />
                ))}
              </datalist>
            </div>

            {/* Employee Filter */}
            <div>
              <Input
                placeholder="Filter by employee..."
                value={employeeFilter}
                onChange={(e) => setEmployeeFilter(e.target.value)}
                list="employees"
              />
              <datalist id="employees">
                {uniqueEmployees.map(employee => (
                  <option key={employee} value={employee} />
                ))}
              </datalist>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Audit Log Table */}
      <Card>
        <CardContent className="p-0">
          {filteredLogs.length === 0 ? (
            <div className="p-8 text-center">
              <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No audit logs found</h3>
              <p className="text-gray-500">
                {auditLogs.length === 0 
                  ? "No review decisions have been made yet."
                  : "No logs match your current filters."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="text-left p-4 font-medium text-gray-900">Challenge Title</th>
                    <th className="text-left p-4 font-medium text-gray-900">Employee Name</th>
                    <th className="text-left p-4 font-medium text-gray-900">Action</th>
                    <th className="text-left p-4 font-medium text-gray-900">Reviewer Name</th>
                    <th className="text-left p-4 font-medium text-gray-900">Date/Time</th>
                    <th className="text-left p-4 font-medium text-gray-900">Comments/Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.map((log, index) => {
                    const dateTime = formatDateTime(log.timestamp);
                    return (
                      <tr key={log.id} className={`border-b ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-blue-50`}>
                        <td className="p-4">
                          <div className="font-medium text-gray-900">
                            {log.challengeTitle}
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center">
                            <User className="w-4 h-4 text-gray-400 mr-2" />
                            <span className="text-gray-900">{log.employeeName}</span>
                          </div>
                        </td>
                        <td className="p-4">
                          {getActionBadge(log.action)}
                          {log.pointsAwarded && (
                            <div className="text-sm text-green-600 mt-1">
                              +{log.pointsAwarded} pts
                            </div>
                          )}
                        </td>
                        <td className="p-4">
                          <span className="text-gray-900">{log.reviewerName}</span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center text-sm">
                            <Calendar className="w-4 h-4 text-gray-400 mr-2" />
                            <div>
                              <div className="text-gray-900">{dateTime.date}</div>
                              <div className="text-gray-500">{dateTime.time}</div>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="text-sm text-gray-700 max-w-xs">
                            {log.comments || log.reason || '-'}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
