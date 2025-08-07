/**
 * Utility to force a complete data refresh after critical operations like deletions
 * This ensures data consistency across all components and localStorage
 */

export function forceDataRefresh() {
  try {
    // Dispatch multiple events to ensure all components refresh
    window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));
    window.dispatchEvent(new CustomEvent('challengeHub:forceRefresh'));
    
    // Force a component re-render by updating localStorage timestamp
    const timestamp = Date.now().toString();
    localStorage.setItem('challengeHub_lastRefresh', timestamp);
    
    console.log('🔄 Forced data refresh triggered');
  } catch (error) {
    console.error('Error forcing data refresh:', error);
  }
}

export function clearAllChallengeData() {
  try {
    // Clear all challenge-related localStorage data
    const keys = [
      'challengeHub_challenges',
      'challengeHub_acceptances', 
      'challengeHub_submissions',
      'challengeHub_reviews',
      'challengeHub_auditLogs'
    ];
    
    keys.forEach(key => {
      localStorage.removeItem(key);
    });
    
    console.log('🧹 Cleared all challenge data from localStorage');
    
    // Force refresh after clearing
    forceDataRefresh();
    
    return true;
  } catch (error) {
    console.error('Error clearing challenge data:', error);
    return false;
  }
}
