// State Debugger - JavaScript version

/**
 * Debug dashboard state
 */
export const debugDashboardState = () => {
  console.group('🔍 Dashboard State Debug');
  
  try {
    // Check localStorage
    const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
    const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
    const challenges = JSON.parse(localStorage.getItem('challengeHub_challenges') || '[]');
    const user = JSON.parse(localStorage.getItem('challengeHub_user') || 'null');
    
    console.log('Current User:', user);
    console.log('Challenges:', challenges.length);
    console.log('Acceptances:', acceptances.length);
    console.log('Submissions:', submissions.length);
    
    // Check for active acceptances
    if (user) {
      const userAcceptances = acceptances.filter(acc => acc.username === user.username);
      const activeAcceptances = userAcceptances.filter(acc => 
        ['Accepted', 'Submitted', 'Pending Review', 'Under Review'].includes(acc.status)
      );
      
      console.log(`User ${user.username} acceptances:`, userAcceptances.length);
      console.log(`Active acceptances:`, activeAcceptances.length);
      
      if (activeAcceptances.length > 0) {
        console.log('Active acceptance details:', activeAcceptances);
      }
    }
    
  } catch (error) {
    console.error('Error debugging dashboard state:', error);
  }
  
  console.groupEnd();
};

/**
 * Fix common state issues
 */
export const fixCommonStateIssues = () => {
  console.log('🔧 Fixing common state issues...');
  
  try {
    // Remove any duplicate acceptances
    const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
    const uniqueAcceptances = [];
    const seen = new Set();
    
    acceptances.forEach(acc => {
      const key = `${acc.username}_${acc.challengeId}`;
      if (!seen.has(key)) {
        seen.add(key);
        uniqueAcceptances.push(acc);
      }
    });
    
    if (uniqueAcceptances.length !== acceptances.length) {
      localStorage.setItem('challengeHub_acceptances', JSON.stringify(uniqueAcceptances));
      console.log(`✅ Removed ${acceptances.length - uniqueAcceptances.length} duplicate acceptances`);
    }
    
    // Remove withdrawn acceptances older than 7 days
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const filteredAcceptances = uniqueAcceptances.filter(acc => {
      if (acc.status === 'Withdrawn') {
        const acceptedDate = new Date(acc.acceptedAt);
        return acceptedDate > oneWeekAgo;
      }
      return true;
    });
    
    if (filteredAcceptances.length !== uniqueAcceptances.length) {
      localStorage.setItem('challengeHub_acceptances', JSON.stringify(filteredAcceptances));
      console.log(`✅ Removed ${uniqueAcceptances.length - filteredAcceptances.length} old withdrawn acceptances`);
    }
    
    console.log('✅ State fixes completed');
    
  } catch (error) {
    console.error('Error fixing state issues:', error);
  }
};

/**
 * Reset user state
 */
export const resetUserState = (username) => {
  if (!username) {
    console.error('Username required for state reset');
    return;
  }
  
  try {
    console.log(`🔄 Resetting state for user: ${username}`);
    
    // Remove user acceptances
    const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
    const filteredAcceptances = acceptances.filter(acc => acc.username !== username);
    localStorage.setItem('challengeHub_acceptances', JSON.stringify(filteredAcceptances));
    
    // Remove user submissions
    const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
    const filteredSubmissions = submissions.filter(sub => sub.username !== username);
    localStorage.setItem('challengeHub_submissions', JSON.stringify(filteredSubmissions));
    
    console.log(`✅ Reset completed for ${username}`);
    
  } catch (error) {
    console.error('Error resetting user state:', error);
  }
};

/**
 * Get storage statistics
 */
export const getStorageStats = () => {
  try {
    const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
    const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
    const challenges = JSON.parse(localStorage.getItem('challengeHub_challenges') || '[]');
    
    const stats = {
      acceptances: acceptances.length,
      submissions: submissions.length,
      challenges: challenges.length,
      users: [...new Set(acceptances.map(acc => acc.username))].length,
      activeAcceptances: acceptances.filter(acc => 
        ['Accepted', 'Submitted', 'Pending Review', 'Under Review'].includes(acc.status)
      ).length
    };
    
    console.log('📊 Storage Statistics:', stats);
    return stats;
    
  } catch (error) {
    console.error('Error getting storage stats:', error);
    return null;
  }
};

// Make functions available globally for debugging
if (typeof window !== 'undefined') {
  window.debugDashboardState = debugDashboardState;
  window.fixCommonStateIssues = fixCommonStateIssues;
  window.resetUserState = resetUserState;
  window.getStorageStats = getStorageStats;
}
