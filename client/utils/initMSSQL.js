/**
 * Initialize MSSQL connection for Challenge Hub
 * This utility sets up the connection to Microsoft SQL Server database
 */

console.log('🗄️ MSSQL Database Initialization');

// Test MSSQL connection on app startup
const testMSSQLConnection = async () => {
  try {
    const response = await fetch('/api/mssql/test');
    if (response.ok) {
      const data = await response.json();
      console.log('✅ MSSQL connection test successful:', data);
      
      // Make MSSQL status available globally
      window.mssqlStatus = 'connected';
      window.mssqlTestResult = data;
    } else {
      console.log('⚠️ MSSQL connection test failed:', response.status);
      window.mssqlStatus = 'disconnected';
    }
  } catch (error) {
    console.log('⚠️ MSSQL not available:', error.message);
    window.mssqlStatus = 'disconnected';
  }
};

// Test connection with a small delay to allow server to start
setTimeout(() => {
  testMSSQLConnection();
}, 1000);

// Make MSSQL utilities available globally for debugging
window.testMSSQLConnection = testMSSQLConnection;

export { testMSSQLConnection };
