// Data Persistence Monitor Utility
// Logs all localStorage operations for debugging and confirmation

export const DataPersistenceMonitor = {
  logStorageOperation: (operation, key, dataLength) => {
    const timestamp = new Date().toLocaleTimeString();
    if (dataLength !== undefined) {
      console.log(`🔄 [${timestamp}] ${operation}: ${key} (${dataLength} records)`);
    } else {
      console.log(`🔄 [${timestamp}] ${operation}: ${key}`);
    }
  },

  logSuccessfulSave: (dataType, count) => {
    console.log(`✅ ${dataType} successfully saved: ${count} records`);
  },

  logSuccessfulLoad: (dataType, count) => {
    console.log(`📥 ${dataType} successfully loaded: ${count} records`);
  },

  logDataAction: (action, details) => {
    console.log(`🎯 ${action}: ${details}`);
  },

  // Get localStorage usage summary
  getStorageSummary: () => {
    const keys = ['challenges', 'challengeHub_acceptances', 'challengeHub_submissions', 'challengeHub_reviews'];
    const summary = keys.map(key => {
      const data = localStorage.getItem(key);
      try {
        const parsed = data ? JSON.parse(data) : null;
        const length = Array.isArray(parsed) ? parsed.length : (parsed ? 1 : 0);
        return { key, length, hasData: !!data };
      } catch (error) {
        return { key, length: 0, hasData: false, error: 'Parse error' };
      }
    });

    console.log('💾 Storage Summary:', summary);
    return summary;
  },

  // Monitor storage changes
  startMonitoring: () => {
    const originalSetItem = localStorage.setItem;
    localStorage.setItem = function(key, value) {
      if (key.startsWith('challengeHub_') || key === 'challenges') {
        DataPersistenceMonitor.logStorageOperation('SAVE', key);
      }
      return originalSetItem.apply(this, arguments);
    };

    const originalGetItem = localStorage.getItem;
    localStorage.getItem = function(key) {
      const result = originalGetItem.apply(this, arguments);
      if (key.startsWith('challengeHub_') || key === 'challenges') {
        DataPersistenceMonitor.logStorageOperation('LOAD', key);
      }
      return result;
    };

    console.log('🔍 Storage monitoring activated');
  }
};
