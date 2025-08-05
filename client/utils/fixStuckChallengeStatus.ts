/**
 * Utility to fix stuck challenge acceptance status after manager review
 */

export const fixStuckChallengeStatus = (username: string) => {
  console.log(`🔧 Fixing stuck challenge status for ${username}...`);
  
  try {
    const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
    console.log('Current acceptances:', acceptances);
    
    // Find any acceptances for this user
    const userAcceptances = acceptances.filter((acc: any) => acc.username === username);
    console.log(`User ${username} acceptances:`, userAcceptances);
    
    // Check for any "stuck" active statuses that should be non-active
    const activeStatuses = ['Accepted', 'Submitted', 'Pending Review', 'Under Review'];
    const nonActiveStatuses = ['Approved', 'Rejected', 'Needs Rework', 'Withdrawn'];
    
    const stuckAcceptances = userAcceptances.filter((acc: any) => 
      activeStatuses.includes(acc.status) && 
      // Check if this challenge has been reviewed (look for any completion status)
      acceptances.some((otherAcc: any) => 
        otherAcc.username === username && 
        otherAcc.challengeId === acc.challengeId && 
        nonActiveStatuses.includes(otherAcc.status)
      )
    );
    
    console.log('Stuck acceptances found:', stuckAcceptances);
    
    if (stuckAcceptances.length > 0) {
      // Update stuck acceptances to Needs Rework (safe default for reviewed challenges)
      const updatedAcceptances = acceptances.map((acc: any) => {
        const isStuck = stuckAcceptances.some(stuck => 
          stuck.username === acc.username && stuck.challengeId === acc.challengeId
        );
        
        if (isStuck) {
          console.log(`Updating stuck acceptance: ${acc.challengeId} from ${acc.status} to Needs Rework`);
          return { ...acc, status: 'Needs Rework' };
        }
        
        return acc;
      });
      
      localStorage.setItem('challengeHub_acceptances', JSON.stringify(updatedAcceptances));
      
      // Trigger data refresh events
      window.dispatchEvent(new CustomEvent('challengeHub:acceptanceChanged'));
      window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));
      
      console.log('✅ Fixed stuck challenge status, refreshing page...');
      setTimeout(() => window.location.reload(), 500);
      
      return true;
    } else {
      console.log('No stuck acceptances found');
      return false;
    }
  } catch (error) {
    console.error('Error fixing stuck challenge status:', error);
    return false;
  }
};

// Add to window for manual debugging
if (typeof window !== 'undefined') {
  (window as any).fixStuckChallengeStatus = fixStuckChallengeStatus;
  
  // Quick fix for current user
  (window as any).fixMyStuckStatus = () => {
    const user = JSON.parse(localStorage.getItem('challengeHub_user') || '{}');
    if (user.username) {
      return fixStuckChallengeStatus(user.username);
    } else {
      console.log('No user found in localStorage');
      return false;
    }
  };
}
