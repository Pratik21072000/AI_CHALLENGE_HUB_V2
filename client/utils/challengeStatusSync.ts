/**
 * Utility to fix challenge status synchronization issues
 */

export function syncChallengeStatuses(): {
  fixed: number;
  issues: string[];
} {
  const issues: string[] = [];
  let fixed = 0;

  try {
    // Get all data from localStorage
    const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
    const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
    const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');

    console.log('🔄 Syncing challenge statuses...', {
      acceptances: acceptances.length,
      submissions: submissions.length,  
      reviews: reviews.length
    });

    // Check each acceptance for status sync issues
    const updatedAcceptances = acceptances.map((acceptance: any) => {
      const { username, challengeId } = acceptance;
      
      // Find related submission and review
      const submission = submissions.find((sub: any) => 
        sub.username === username && sub.challengeId === challengeId
      );
      
      const review = reviews.find((rev: any) => 
        (rev.username === username && rev.challengeId === challengeId) ||
        rev.submissionId === `${username}-${challengeId}` ||
        rev.submissionId === submission?.id
      );

      let newStatus = acceptance.status;
      let statusChanged = false;

      // If there's a completed review, update acceptance status accordingly
      if (review && review.status) {
        const reviewStatus = review.status.toLowerCase().trim();
        
        if (reviewStatus === 'approved' || reviewStatus === 'approve') {
          if (acceptance.status !== 'Approved') {
            newStatus = 'Approved';
            statusChanged = true;
            issues.push(`${username} - ${challengeId}: Updated from "${acceptance.status}" to "Approved"`);
          }
        } else if (reviewStatus === 'rejected' || reviewStatus === 'reject' || reviewStatus === 'denied') {
          if (acceptance.status !== 'Rejected') {
            newStatus = 'Rejected';
            statusChanged = true;
            issues.push(`${username} - ${challengeId}: Updated from "${acceptance.status}" to "Rejected"`);
          }
        } else if (reviewStatus === 'needs rework' || reviewStatus === 'rework') {
          if (acceptance.status !== 'Needs Rework') {
            newStatus = 'Needs Rework';
            statusChanged = true;
            issues.push(`${username} - ${challengeId}: Updated from "${acceptance.status}" to "Needs Rework"`);
          }
        }
      }

      if (statusChanged) {
        fixed++;
        return { ...acceptance, status: newStatus };
      }
      
      return acceptance;
    });

    // Save updated acceptances if any changes were made
    if (fixed > 0) {
      localStorage.setItem('challengeHub_acceptances', JSON.stringify(updatedAcceptances));

      // Trigger multiple refresh events to ensure all components update
      window.dispatchEvent(new CustomEvent('challengeHub:acceptanceChanged'));
      window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));
      window.dispatchEvent(new CustomEvent('challengeHub:reviewChanged'));
      window.dispatchEvent(new CustomEvent('challengeHub:submissionChanged'));

      // Force a small delay then reload to ensure changes take effect
      setTimeout(() => {
        window.location.reload();
      }, 1000);

      console.log(`✅ Fixed ${fixed} challenge status sync issues - reloading page`);
    } else {
      console.log('✅ No challenge status sync issues found');
    }

    return { fixed, issues };
    
  } catch (error) {
    console.error('❌ Error syncing challenge statuses:', error);
    return { fixed: 0, issues: [`Error: ${error}`] };
  }
}

// Make function globally available for console debugging
(window as any).syncChallengeStatuses = syncChallengeStatuses;
