// Data preservation utility
console.log('🛡️ Data preservation utility loaded');

// Prevent accidental data clearing
const originalClear = localStorage.clear;
localStorage.clear = function() {
  console.warn('⚠️ localStorage.clear() blocked to preserve data');
  // Don't actually clear - just log the attempt
};

// Monitor data changes
const originalSetItem = localStorage.setItem;
localStorage.setItem = function(key, value) {
  if (key.startsWith('challengeHub_')) {
    console.log(`💾 Data preserved: ${key}`);
  }
  return originalSetItem.apply(this, arguments);
};

export const preserveData = () => {
  console.log('🛡️ Data preservation activated');
};
