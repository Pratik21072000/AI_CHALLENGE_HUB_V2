// Cross-role synchronization utility for challenge changes
export function initializeCrossRoleSync() {
  console.log('🔄 Initializing cross-role synchronization...');

  // Listen for storage events from other tabs/windows
  window.addEventListener('storage', (event) => {
    if (event.key?.startsWith('challengeHub_')) {
      console.log(`🔄 Data changed in another tab: ${event.key}`);
      
      // Dispatch appropriate refresh events
      window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));
      
      if (event.key === 'challengeHub_challenges') {
        window.dispatchEvent(new CustomEvent('challengeHub:challengesChanged'));
      } else if (event.key === 'challengeHub_acceptances') {
        window.dispatchEvent(new CustomEvent('challengeHub:acceptanceChanged'));
      } else if (event.key === 'challengeHub_submissions') {
        window.dispatchEvent(new CustomEvent('challengeHub:submissionChanged'));
      } else if (event.key === 'challengeHub_reviews') {
        window.dispatchEvent(new CustomEvent('challengeHub:reviewChanged'));
      }
    }
  });

  // Listen for challenge update events and refresh UI for all roles
  window.addEventListener('challengeHub:challengeUpdated', () => {
    console.log('📝 Challenge updated - refreshing UI for all roles');
    refreshAllContexts();
  });

  window.addEventListener('challengeHub:challengeDeleted', () => {
    console.log('🗑️ Challenge deleted - refreshing UI for all roles');
    refreshAllContexts();
  });

  console.log('✅ Cross-role synchronization initialized');
}

function refreshAllContexts() {
  // Dispatch events that all contexts listen to
  window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));
  window.dispatchEvent(new CustomEvent('challengeHub:challengesChanged'));
  window.dispatchEvent(new CustomEvent('challengeHub:acceptanceChanged'));
  window.dispatchEvent(new CustomEvent('challengeHub:submissionChanged'));
  window.dispatchEvent(new CustomEvent('challengeHub:reviewChanged'));
  
  // Small delay to ensure all contexts have time to update
  setTimeout(() => {
    window.dispatchEvent(new CustomEvent('challengeHub:uiRefresh'));
  }, 100);
}

// Function to trigger a complete UI refresh
export function triggerUIRefresh() {
  console.log('🔄 Triggering complete UI refresh...');
  refreshAllContexts();
  
  // Force re-render of components by updating a timestamp
  window.dispatchEvent(new CustomEvent('challengeHub:forceRefresh', {
    detail: { timestamp: Date.now() }
  }));
}

// Make functions available globally for debugging
if (typeof window !== 'undefined') {
  (window as any).triggerUIRefresh = triggerUIRefresh;
  console.log('🛠️ Cross-role sync utilities loaded. Available: triggerUIRefresh()');
}
