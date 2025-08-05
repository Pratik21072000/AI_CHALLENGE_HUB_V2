/**
 * Comprehensive debugging and state cleanup utility
 */

export const validateDataIntegrity = () => {
  console.log('🔍 VALIDATING DATA INTEGRITY');
  console.log('==============================');

  try {
    // Check if localStorage is accessible
    if (typeof localStorage === 'undefined') {
      console.error('❌ localStorage not available');
      return false;
    }

    // Validate each data store
    const stores = [
      'challengeHub_challenges',
      'challengeHub_acceptances',
      'challengeHub_submissions',
      'challengeHub_reviews'
    ];

    let allValid = true;

    stores.forEach(store => {
      try {
        const data = localStorage.getItem(store);
        if (data) {
          JSON.parse(data); // Test if valid JSON
          console.log(`✅ ${store}: Valid`);
        } else {
          console.log(`⚠️ ${store}: Empty (initializing)`);
          localStorage.setItem(store, '[]');
        }
      } catch (error) {
        console.error(`❌ ${store}: Corrupted JSON - resetting`);
        localStorage.setItem(store, '[]');
        allValid = false;
      }
    });

    console.log(allValid ? '✅ Data integrity check passed' : '⚠️ Some data was reset due to corruption');
    return allValid;
  } catch (error) {
    console.error('❌ Data integrity check failed:', error);
    return false;
  }
};

export const debugUserState = (username: string) => {
  console.log('🔍 DEBUGGING USER STATE FOR:', username);
  console.log('=====================================');
  
  try {
    // Check acceptances
    const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
    const userAcceptances = acceptances.filter((acc: any) => acc.username === username);
    
    console.log('📋 USER ACCEPTANCES:');
    console.log('Total acceptances:', userAcceptances.length);
    userAcceptances.forEach((acc: any, index: number) => {
      console.log(`  ${index + 1}. Challenge: ${acc.challengeId}`);
      console.log(`     Status: ${acc.status}`);
      console.log(`     Accepted: ${acc.acceptedAt}`);
      console.log(`     Committed: ${acc.committedDate}`);
    });
    
    // Check submissions
    const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
    const userSubmissions = submissions.filter((sub: any) => sub.username === username);
    
    console.log('\n📝 USER SUBMISSIONS:');
    console.log('Total submissions:', userSubmissions.length);
    userSubmissions.forEach((sub: any, index: number) => {
      console.log(`  ${index + 1}. Challenge: ${sub.challengeId}`);
      console.log(`     Status: ${sub.status}`);
      console.log(`     Submitted: ${sub.submitted}`);
      console.log(`     Date: ${sub.submittedAt}`);
    });
    
    // Check reviews
    const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');
    const userReviews = reviews.filter((rev: any) => rev.username === username);
    
    console.log('\n📊 USER REVIEWS:');
    console.log('Total reviews:', userReviews.length);
    userReviews.forEach((rev: any, index: number) => {
      console.log(`  ${index + 1}. Challenge: ${rev.challengeId}`);
      console.log(`     Status: ${rev.status}`);
      console.log(`     Reviewed by: ${rev.reviewedBy || 'Not reviewed'}`);
      console.log(`     Points: ${rev.pointsAwarded || 'None'}`);
    });
    
    // Analyze active status
    const activeStatuses = ['Accepted', 'Submitted', 'Pending Review', 'Under Review'];
    const activeAcceptances = userAcceptances.filter((acc: any) => activeStatuses.includes(acc.status));
    
    console.log('\n🔴 ACTIVE CHALLENGES:');
    console.log('Count:', activeAcceptances.length);
    activeAcceptances.forEach((acc: any) => {
      console.log(`  - ${acc.challengeId}: ${acc.status}`);
    });
    
    return {
      acceptances: userAcceptances,
      submissions: userSubmissions,
      reviews: userReviews,
      activeCount: activeAcceptances.length,
      activeAcceptances
    };
  } catch (error) {
    console.error('Error debugging user state:', error);
    return null;
  }
};

export const fixCorruptedState = (username: string) => {
  console.log('🔧 FIXING CORRUPTED STATE FOR:', username);
  console.log('====================================');

  // Safeguard: Check if we recently performed a fix to prevent infinite loops
  const lastFixTime = localStorage.getItem('challengeHub_lastStateFix');
  const now = Date.now();
  if (lastFixTime && (now - parseInt(lastFixTime)) < 10000) { // 10 second cooldown
    console.log('⏳ State fix was recently performed, skipping to prevent loops');
    return false;
  }

  // Record that we're performing a fix
  localStorage.setItem('challengeHub_lastStateFix', now.toString());

  try {
    // Get current state
    const state = debugUserState(username);
    if (!state) return false;
    
    // Strategy 1: Remove phantom acceptances (acceptances without corresponding submissions)
    const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
    const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
    const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');
    
    console.log('🧹 Cleaning up phantom acceptances...');
    
    const cleanedAcceptances = acceptances.filter((acc: any) => {
      if (acc.username !== username) return true; // Keep other users' data
      
      const hasSubmission = submissions.some((sub: any) => 
        sub.username === username && sub.challengeId === acc.challengeId
      );
      
      const hasReview = reviews.some((rev: any) => 
        rev.username === username && rev.challengeId === acc.challengeId
      );
      
      // Keep if: it has a submission OR it has a review OR it's in final state
      const finalStates = ['Approved', 'Rejected', 'Needs Rework', 'Withdrawn'];
      const shouldKeep = hasSubmission || hasReview || finalStates.includes(acc.status);
      
      if (!shouldKeep) {
        console.log(`  ❌ Removing phantom acceptance: ${acc.challengeId} (${acc.status})`);
      }
      
      return shouldKeep;
    });
    
    // Strategy 2: Fix inconsistent statuses
    console.log('🔄 Fixing inconsistent statuses...');
    
    const fixedAcceptances = cleanedAcceptances.map((acc: any) => {
      if (acc.username !== username) return acc;
      
      const submission = submissions.find((sub: any) => 
        sub.username === username && sub.challengeId === acc.challengeId
      );
      
      const review = reviews.find((rev: any) => 
        rev.username === username && rev.challengeId === acc.challengeId
      );
      
      // If there's a review, use the review status
      if (review) {
        const reviewStatusMap: Record<string, string> = {
          'Approved': 'Approved',
          'Rejected': 'Rejected', 
          'Needs Rework': 'Needs Rework'
        };
        
        const newStatus = reviewStatusMap[review.status] || acc.status;
        if (newStatus !== acc.status) {
          console.log(`  🔄 Fixing status: ${acc.challengeId} ${acc.status} -> ${newStatus}`);
          return { ...acc, status: newStatus };
        }
      }
      
      // If there's a submission but no review, status should be Pending Review
      if (submission && submission.submitted && !review) {
        if (acc.status !== 'Pending Review') {
          console.log(`  🔄 Fixing status: ${acc.challengeId} ${acc.status} -> Pending Review`);
          return { ...acc, status: 'Pending Review' };
        }
      }
      
      return acc;
    });
    
    // Strategy 3: Remove duplicates
    console.log('🧹 Removing duplicates...');
    const deduplicatedAcceptances = fixedAcceptances.filter((acc: any, index: number) => {
      const firstIndex = fixedAcceptances.findIndex((other: any) => 
        other.username === acc.username && other.challengeId === acc.challengeId
      );
      return index === firstIndex;
    });
    
    // Save cleaned data
    localStorage.setItem('challengeHub_acceptances', JSON.stringify(deduplicatedAcceptances));
    
    // Trigger refresh events
    window.dispatchEvent(new CustomEvent('challengeHub:acceptanceChanged'));
    window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));
    
    console.log('✅ State cleanup completed!');
    console.log('🔄 Triggering data refresh events...');

    // Debug again to show results
    setTimeout(() => {
      console.log('\n📊 STATE AFTER CLEANUP:');
      debugUserState(username);
      console.log('💡 If issues persist, try refreshing the page manually.');
    }, 500);

    return true;
  } catch (error) {
    console.error('Error fixing corrupted state:', error);
    return false;
  }
};

export const emergencyStateReset = (username: string) => {
  console.log('🚨 EMERGENCY STATE RESET FOR:', username);
  console.log('==================================');

  if (!confirm(`This will reset your challenge ACCEPTANCES and SUBMISSIONS but preserve challenges you created.\n\nAre you sure you want to continue?`)) {
    return false;
  }

  try {
    // Get all data
    const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
    const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
    const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');
    const challenges = JSON.parse(localStorage.getItem('challengeHub_challenges') || '[]');

    // Only remove user's acceptances and submissions - preserve created challenges
    const cleanedAcceptances = acceptances.filter((acc: any) => acc.username !== username);
    const cleanedSubmissions = submissions.filter((sub: any) => sub.username !== username);
    const cleanedReviews = reviews.filter((rev: any) => rev.username !== username);

    // Keep challenges created by this user
    const userCreatedChallenges = challenges.filter((ch: any) => ch.createdBy === username);
    console.log(`💾 Preserving ${userCreatedChallenges.length} challenges created by ${username}`);
    if (userCreatedChallenges.length > 0) {
      userCreatedChallenges.forEach((ch: any) => {
        console.log(`  - ${ch.title}`);
      });
    }

    // Save cleaned data
    localStorage.setItem('challengeHub_acceptances', JSON.stringify(cleanedAcceptances));
    localStorage.setItem('challengeHub_submissions', JSON.stringify(cleanedSubmissions));
    localStorage.setItem('challengeHub_reviews', JSON.stringify(cleanedReviews));
    // Note: We don't touch challengeHub_challenges - those are preserved

    // Trigger refresh
    window.dispatchEvent(new CustomEvent('challengeHub:acceptanceChanged'));
    window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));

    console.log('✅ Emergency reset completed! User acceptances/submissions cleared but created challenges preserved.');

    // Refresh page
    setTimeout(() => window.location.reload(), 1000);

    return true;
  } catch (error) {
    console.error('Error during emergency reset:', error);
    return false;
  }
};

// Add to window for debugging
if (typeof window !== 'undefined') {
  (window as any).debugUserState = debugUserState;
  (window as any).fixCorruptedState = fixCorruptedState;
  (window as any).emergencyStateReset = emergencyStateReset;
  (window as any).validateDataIntegrity = validateDataIntegrity;
  
  // Quick helpers
  (window as any).debugMyState = () => {
    const user = JSON.parse(localStorage.getItem('challengeHub_user') || '{}');
    if (user.username) {
      return debugUserState(user.username);
    } else {
      console.log('No user found');
      return null;
    }
  };
  
  (window as any).fixMyState = () => {
    const user = JSON.parse(localStorage.getItem('challengeHub_user') || '{}');
    if (user.username) {
      return fixCorruptedState(user.username);
    } else {
      console.log('No user found');
      return false;
    }
  };
  
  (window as any).resetMyState = () => {
    const user = JSON.parse(localStorage.getItem('challengeHub_user') || '{}');
    if (user.username) {
      return emergencyStateReset(user.username);
    } else {
      console.log('No user found');
      return false;
    }
  };
}
