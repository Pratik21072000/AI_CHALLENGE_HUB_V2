/**
 * Comprehensive Challenge Flow Fixer
 * Fixes common issues preventing challenge submission flow completion
 */

export const fixChallengeSubmissionFlow = (username: string): { success: boolean; message: string; fixesApplied: string[] } => {
  console.log('🔧 FIXING CHALLENGE SUBMISSION FLOW');
  console.log('==================================');
  
  const fixesApplied: string[] = [];
  
  try {
    // Load all data
    const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
    const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
    const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');
    const challenges = JSON.parse(localStorage.getItem('challengeHub_challenges') || '[]');

    console.log('📊 Current data state:', {
      acceptances: acceptances.length,
      submissions: submissions.length,
      reviews: reviews.length,
      challenges: challenges.length
    });

    // Fix 1: Remove ghost acceptances (accepted but no actual acceptance record)
    const userAcceptances = acceptances.filter((acc: any) => acc.username === username);
    let ghostAcceptances = 0;
    
    userAcceptances.forEach((acc: any, index: number) => {
      // Check for malformed acceptance data
      if (!acc.challengeId || !acc.status || !acc.committedDate) {
        console.log(`🔧 Removing malformed acceptance:`, acc);
        acceptances.splice(acceptances.indexOf(acc), 1);
        ghostAcceptances++;
      }
    });

    if (ghostAcceptances > 0) {
      fixesApplied.push(`Removed ${ghostAcceptances} malformed acceptances`);
    }

    // Fix 2: Fix stuck "Accepted" status that should be "Submitted"
    const userSubmissions = submissions.filter((sub: any) => sub.username === username);
    let statusFixed = 0;

    userSubmissions.forEach((submission: any) => {
      const acceptance = acceptances.find((acc: any) => 
        acc.username === username && acc.challengeId === submission.challengeId
      );
      
      if (acceptance && acceptance.status === 'Accepted' && submission.submitted) {
        console.log(`🔧 Updating acceptance status from Accepted to Submitted for challenge ${submission.challengeId}`);
        acceptance.status = 'Submitted';
        statusFixed++;
      }
    });

    if (statusFixed > 0) {
      fixesApplied.push(`Fixed ${statusFixed} stuck acceptance statuses`);
    }

    // Fix 3: Ensure submissions have proper IDs and structure
    let submissionFixed = 0;
    submissions.forEach((submission: any) => {
      if (submission.username === username) {
        let needsUpdate = false;
        
        // Ensure proper ID format
        if (!submission.id || !submission.id.startsWith('sub_')) {
          submission.id = `sub_${submission.username}_${submission.challengeId}_${Date.now()}`;
          needsUpdate = true;
        }
        
        // Ensure submitted flag
        if (submission.submitted === undefined) {
          submission.submitted = true;
          needsUpdate = true;
        }
        
        // Ensure status
        if (!submission.status) {
          submission.status = 'Submitted';
          needsUpdate = true;
        }

        if (needsUpdate) {
          submissionFixed++;
        }
      }
    });

    if (submissionFixed > 0) {
      fixesApplied.push(`Fixed ${submissionFixed} submission records`);
    }

    // Fix 4: Create missing reviews for submitted challenges
    let reviewsCreated = 0;
    const submittedAcceptances = acceptances.filter((acc: any) => 
      acc.username === username && acc.status === 'Submitted'
    );

    submittedAcceptances.forEach((acceptance: any) => {
      const existingReview = reviews.find((rev: any) => 
        rev.challengeId === acceptance.challengeId && rev.username === username
      );

      if (!existingReview) {
        const submission = submissions.find((sub: any) => 
          sub.challengeId === acceptance.challengeId && sub.username === username
        );

        if (submission) {
          console.log(`🔧 Creating missing review for challenge ${acceptance.challengeId}`);
          
          const newReview = {
            submissionId: `${username}-${acceptance.challengeId}`,
            challengeId: acceptance.challengeId,
            username: username,
            status: 'Pending Review',
            submissionDate: submission.submittedAt,
            commitmentDate: acceptance.committedDate,
            isOnTime: new Date(submission.submittedAt) <= new Date(acceptance.committedDate)
          };

          reviews.push(newReview);
          reviewsCreated++;
        }
      }
    });

    if (reviewsCreated > 0) {
      fixesApplied.push(`Created ${reviewsCreated} missing reviews`);
    }

    // Fix 5: Handle orphaned "active" challenges (accepted but no valid challenge exists)
    let orphansRemoved = 0;
    acceptances.forEach((acceptance: any, index: number) => {
      if (acceptance.username === username) {
        const challengeExists = challenges.find((ch: any) => ch.id === acceptance.challengeId);
        if (!challengeExists) {
          console.log(`🔧 Removing orphaned acceptance for non-existent challenge ${acceptance.challengeId}`);
          acceptances.splice(index, 1);
          orphansRemoved++;
        }
      }
    });

    if (orphansRemoved > 0) {
      fixesApplied.push(`Removed ${orphansRemoved} orphaned acceptances`);
    }

    // Save all fixes
    if (fixesApplied.length > 0) {
      localStorage.setItem('challengeHub_acceptances', JSON.stringify(acceptances));
      localStorage.setItem('challengeHub_submissions', JSON.stringify(submissions));
      localStorage.setItem('challengeHub_reviews', JSON.stringify(reviews));

      // Trigger data refresh events
      window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));
      window.dispatchEvent(new CustomEvent('challengeHub:acceptanceChanged'));
      
      console.log('✅ Applied fixes:', fixesApplied);
      
      return {
        success: true,
        message: `Successfully applied ${fixesApplied.length} fixes to challenge flow`,
        fixesApplied
      };
    } else {
      console.log('ℹ️ No issues found - challenge flow appears to be working correctly');
      return {
        success: true,
        message: 'No issues detected - challenge flow is working correctly',
        fixesApplied: []
      };
    }

  } catch (error) {
    console.error('❌ Error fixing challenge flow:', error);
    return {
      success: false,
      message: `Error fixing challenge flow: ${error}`,
      fixesApplied: []
    };
  }
};

// Emergency reset for completely stuck states
export const emergencyResetChallengeFlow = (username: string): void => {
  console.log('🚨 EMERGENCY RESET - CLEARING ALL USER CHALLENGE DATA');
  console.log('====================================================');
  
  try {
    const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
    const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
    const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');

    // Remove all user data but preserve challenges and other users' data
    const filteredAcceptances = acceptances.filter((acc: any) => acc.username !== username);
    const filteredSubmissions = submissions.filter((sub: any) => sub.username !== username);
    const filteredReviews = reviews.filter((rev: any) => rev.username !== username);

    localStorage.setItem('challengeHub_acceptances', JSON.stringify(filteredAcceptances));
    localStorage.setItem('challengeHub_submissions', JSON.stringify(filteredSubmissions));
    localStorage.setItem('challengeHub_reviews', JSON.stringify(filteredReviews));

    // Trigger refresh
    window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));
    window.dispatchEvent(new CustomEvent('challengeHub:acceptanceChanged'));

    console.log(`✅ Emergency reset completed for user ${username}`);
    alert(`Emergency reset completed for ${username}. You can now start fresh with challenges.`);
    
    // Reload page to ensure clean state
    setTimeout(() => window.location.reload(), 1000);
    
  } catch (error) {
    console.error('❌ Emergency reset failed:', error);
    alert('Emergency reset failed. Please contact support.');
  }
};

// Make functions globally available for console debugging
(window as any).fixChallengeSubmissionFlow = fixChallengeSubmissionFlow;
(window as any).emergencyResetChallengeFlow = emergencyResetChallengeFlow;

console.log('🛠️ Challenge flow fixer loaded. Use fixChallengeSubmissionFlow(username) or emergencyResetChallengeFlow(username) in console.');
