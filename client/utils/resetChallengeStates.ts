// Utility to reset all challenge states and clear stuck conditions
export function resetAllChallengeStates() {
  console.log('🔧 Starting complete challenge state reset...');
  
  // Clear all localStorage data related to challenges
  const keysToRemove = [
    'challengeHub_acceptances',
    'challengeHub_submissions',
    'challengeHub_reviews',
    'challengeHub_auditLogs'
  ];
  
  keysToRemove.forEach(key => {
    localStorage.removeItem(key);
    console.log(`🗑️ Cleared ${key}`);
  });
  
  // Keep challenges and users data but clear all interaction data
  console.log('✅ All challenge interaction states have been reset');
  
  // Dispatch events to refresh all contexts
  window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));
  window.dispatchEvent(new CustomEvent('challengeHub:acceptanceChanged'));
  window.dispatchEvent(new CustomEvent('challengeHub:submissionChanged'));
  window.dispatchEvent(new CustomEvent('challengeHub:reviewChanged'));
  
  return {
    success: true,
    message: 'All challenge states have been reset. All employees can now accept challenges.',
    clearedKeys: keysToRemove
  };
}

export function resetUserChallengeState(username: string) {
  console.log(`🔧 Resetting challenge state for user: ${username}`);
  
  // Get current data
  const acceptancesStr = localStorage.getItem('challengeHub_acceptances');
  const submissionsStr = localStorage.getItem('challengeHub_submissions');
  const reviewsStr = localStorage.getItem('challengeHub_reviews');
  const auditLogsStr = localStorage.getItem('challengeHub_auditLogs');
  
  try {
    // Remove all data for specific user
    if (acceptancesStr) {
      const acceptances = JSON.parse(acceptancesStr);
      const filtered = acceptances.filter((acc: any) => acc.username !== username);
      localStorage.setItem('challengeHub_acceptances', JSON.stringify(filtered));
      console.log(`🗑️ Removed ${acceptances.length - filtered.length} acceptances for ${username}`);
    }
    
    if (submissionsStr) {
      const submissions = JSON.parse(submissionsStr);
      const filtered = submissions.filter((sub: any) => sub.username !== username);
      localStorage.setItem('challengeHub_submissions', JSON.stringify(filtered));
      console.log(`🗑️ Removed ${submissions.length - filtered.length} submissions for ${username}`);
    }
    
    if (reviewsStr) {
      const reviews = JSON.parse(reviewsStr);
      const filtered = reviews.filter((rev: any) => rev.username !== username);
      localStorage.setItem('challengeHub_reviews', JSON.stringify(filtered));
      console.log(`🗑️ Removed ${reviews.length - filtered.length} reviews for ${username}`);
    }
    
    if (auditLogsStr) {
      const auditLogs = JSON.parse(auditLogsStr);
      const filtered = auditLogs.filter((log: any) => log.employeeUsername !== username);
      localStorage.setItem('challengeHub_auditLogs', JSON.stringify(filtered));
      console.log(`🗑️ Removed ${auditLogs.length - filtered.length} audit logs for ${username}`);
    }
    
    // Dispatch events to refresh contexts
    window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));
    window.dispatchEvent(new CustomEvent('challengeHub:acceptanceChanged'));
    
    return {
      success: true,
      message: `Challenge state reset for ${username}. They can now accept challenges.`,
      username
    };
    
  } catch (error) {
    console.error('❌ Error resetting user state:', error);
    return {
      success: false,
      message: `Failed to reset state for ${username}`,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

export function diagnoseStuckStates() {
  console.log('🔍 Diagnosing stuck challenge states...');
  
  const acceptancesStr = localStorage.getItem('challengeHub_acceptances');
  const submissionsStr = localStorage.getItem('challengeHub_submissions');
  const reviewsStr = localStorage.getItem('challengeHub_reviews');
  
  const diagnosis = {
    acceptances: acceptancesStr ? JSON.parse(acceptancesStr) : [],
    submissions: submissionsStr ? JSON.parse(submissionsStr) : [],
    reviews: reviewsStr ? JSON.parse(reviewsStr) : [],
    issues: [] as string[]
  };
  
  // Check for acceptances without submissions
  diagnosis.acceptances.forEach((acc: any) => {
    const hasSubmission = diagnosis.submissions.some((sub: any) => 
      sub.username === acc.username && sub.challengeId === acc.challengeId && sub.submitted
    );
    
    if (['Accepted', 'Submitted', 'Pending Review', 'Under Review'].includes(acc.status) && !hasSubmission) {
      diagnosis.issues.push(`${acc.username} has accepted ${acc.challengeId} but no submission found`);
    }
  });
  
  // Check for orphaned submissions
  diagnosis.submissions.forEach((sub: any) => {
    const hasAcceptance = diagnosis.acceptances.some((acc: any) => 
      acc.username === sub.username && acc.challengeId === sub.challengeId
    );
    
    if (sub.submitted && !hasAcceptance) {
      diagnosis.issues.push(`${sub.username} has submission for ${sub.challengeId} but no acceptance found`);
    }
  });
  
  console.log('📊 Diagnosis results:', diagnosis);
  return diagnosis;
}

// Make functions available globally for debugging
if (typeof window !== 'undefined') {
  (window as any).resetAllChallengeStates = resetAllChallengeStates;
  (window as any).resetUserChallengeState = resetUserChallengeState;
  (window as any).diagnoseStuckStates = diagnoseStuckStates;
  
  console.log('🛠️ Challenge state reset utilities loaded. Available functions:');
  console.log('  - resetAllChallengeStates(): Reset all challenge states for all users');
  console.log('  - resetUserChallengeState(username): Reset states for specific user');
  console.log('  - diagnoseStuckStates(): Diagnose data inconsistencies');
}
