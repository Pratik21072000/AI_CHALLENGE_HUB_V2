interface ChallengeData {
  acceptance?: any;
  submission?: any;
  review?: any;
  status: string;
  isActive: boolean;
  reason: string;
}

export function diagnoseAcceptanceIssue(username: string): {
  canAcceptNew: boolean;
  activeChallenge: string | null;
  challenges: ChallengeData[];
  issues: string[];
} {
  // Get all data from localStorage
  const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
  const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
  const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');

  console.log('🔍 Diagnosing acceptance issue for:', username);
  console.log('📊 Data counts:', {
    acceptances: acceptances.length,
    submissions: submissions.length,
    reviews: reviews.length
  });

  const userAcceptances = acceptances.filter((acc: any) => acc.username === username);
  const issues: string[] = [];
  const challenges: ChallengeData[] = [];
  let activeChallenge: string | null = null;

  userAcceptances.forEach((acceptance: any) => {
    const submission = submissions.find((sub: any) => 
      sub.username === username && sub.challengeId === acceptance.challengeId
    );
    
    const review = reviews.find((rev: any) => 
      rev.username === username && rev.challengeId === acceptance.challengeId
    );

    let status = acceptance.status;
    let isActive = false;
    let reason = '';

    // Determine actual status based on review
    if (review) {
      switch (review.status?.toLowerCase()) {
        case 'approved':
          status = 'Approved';
          isActive = false;
          reason = 'Challenge completed with approval';
          break;
        case 'rejected':
        case 'denied':
          status = 'Rejected';
          isActive = false;
          reason = 'Challenge completed with rejection';
          break;
        case 'needs rework':
        case 'rework':
          status = 'Needs Rework';
          isActive = false;
          reason = 'Challenge completed but needs rework';
          break;
        default:
          status = 'Under Review';
          isActive = true;
          reason = 'Review exists but status unclear';
      }
    } else if (submission) {
      status = 'Pending Review';
      isActive = true;
      reason = 'Submitted but not reviewed yet';
    } else {
      status = 'Accepted';
      isActive = true;
      reason = 'Accepted but not submitted yet';
    }

    // Check for mismatches
    if (acceptance.status !== status) {
      issues.push(`Challenge ${acceptance.challengeId}: Acceptance status "${acceptance.status}" doesn't match actual status "${status}"`);
    }

    if (isActive && !activeChallenge) {
      activeChallenge = acceptance.challengeId;
    }

    challenges.push({
      acceptance,
      submission,
      review,
      status,
      isActive,
      reason
    });
  });

  const canAcceptNew = !challenges.some(c => c.isActive);

  console.log('📋 Diagnosis Results:', {
    canAcceptNew,
    activeChallenge,
    challengeCount: challenges.length,
    issues: issues.length,
    challenges: challenges.map(c => ({
      challengeId: c.acceptance.challengeId,
      status: c.status,
      isActive: c.isActive,
      reason: c.reason
    }))
  });

  return {
    canAcceptNew,
    activeChallenge,
    challenges,
    issues
  };
}

export function fixAcceptanceState(username: string): {
  success: boolean;
  fixesApplied: string[];
  message: string;
} {
  console.log('🔧 Fixing acceptance state for:', username);
  
  const diagnosis = diagnoseAcceptanceIssue(username);
  const fixesApplied: string[] = [];

  if (diagnosis.issues.length === 0 && diagnosis.canAcceptNew) {
    return {
      success: true,
      fixesApplied: [],
      message: 'No issues found - user can accept new challenges'
    };
  }

  // Get current data
  const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
  const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');

  // Fix each challenge's acceptance status
  let updated = false;
  
  diagnosis.challenges.forEach(challengeData => {
    const { acceptance, review } = challengeData;
    let correctStatus = acceptance.status;

    // Determine correct status based on review
    if (review) {
      switch (review.status?.toLowerCase()) {
        case 'approved':
          correctStatus = 'Approved';
          break;
        case 'rejected':
        case 'denied':
          correctStatus = 'Rejected';
          break;
        case 'needs rework':
        case 'rework':
          correctStatus = 'Needs Rework';
          break;
      }
    }

    // Update if different
    if (acceptance.status !== correctStatus) {
      const index = acceptances.findIndex((acc: any) => 
        acc.username === username && acc.challengeId === acceptance.challengeId
      );
      
      if (index >= 0) {
        acceptances[index].status = correctStatus;
        fixesApplied.push(`Updated ${acceptance.challengeId} status from "${acceptance.status}" to "${correctStatus}"`);
        updated = true;
      }
    }
  });

  // Save updated acceptances
  if (updated) {
    localStorage.setItem('challengeHub_acceptances', JSON.stringify(acceptances));
    
    // Trigger refresh events
    window.dispatchEvent(new CustomEvent('challengeHub:acceptanceChanged'));
    window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));
    
    console.log('✅ Fixed acceptance states, triggering refresh...');
  }

  const finalDiagnosis = diagnoseAcceptanceIssue(username);
  
  return {
    success: finalDiagnosis.canAcceptNew,
    fixesApplied,
    message: finalDiagnosis.canAcceptNew 
      ? `Fixed ${fixesApplied.length} issues - user can now accept new challenges`
      : `Applied ${fixesApplied.length} fixes but user still has active challenge: ${finalDiagnosis.activeChallenge}`
  };
}

export function createTestCompletedChallenge(username: string): void {
  console.log('🧪 Creating test completed challenge for:', username);
  
  // Get existing data
  const challenges = JSON.parse(localStorage.getItem('challengeHub_challenges') || '[]');
  const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
  const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
  const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');

  if (challenges.length === 0) {
    console.log('❌ No challenges found. Create a challenge first.');
    return;
  }

  const challengeId = challenges[0].id;
  const now = new Date().toISOString();
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  // Remove any existing data for this challenge
  const cleanAcceptances = acceptances.filter((acc: any) => 
    !(acc.username === username && acc.challengeId === challengeId)
  );
  const cleanSubmissions = submissions.filter((sub: any) => 
    !(sub.username === username && sub.challengeId === challengeId)
  );
  const cleanReviews = reviews.filter((rev: any) => 
    !(rev.username === username && rev.challengeId === challengeId)
  );

  // Create completed challenge flow
  cleanAcceptances.push({
    id: `acc_${username}_${challengeId}_${Date.now()}`,
    username,
    challengeId,
    status: 'Approved', // Set to final status
    committedDate: now,
    acceptedAt: yesterday
  });

  cleanSubmissions.push({
    id: `sub_${username}_${challengeId}_${Date.now()}`,
    username,
    challengeId,
    solutionText: 'Test completed solution',
    submittedAt: yesterday,
    submitted: true
  });

  cleanReviews.push({
    id: `rev_${username}_${challengeId}_${Date.now()}`,
    submissionId: `${username}-${challengeId}`,
    challengeId,
    username,
    status: 'approved',
    pointsAwarded: 500,
    reviewerComment: 'Test approved review - great work!',
    reviewedAt: now,
    reviewedBy: 'Test Manager'
  });

  // Save all data
  localStorage.setItem('challengeHub_acceptances', JSON.stringify(cleanAcceptances));
  localStorage.setItem('challengeHub_submissions', JSON.stringify(cleanSubmissions));
  localStorage.setItem('challengeHub_reviews', JSON.stringify(cleanReviews));

  // Trigger refresh
  window.dispatchEvent(new CustomEvent('challengeHub:acceptanceChanged'));
  window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));

  console.log('✅ Created completed challenge - user should now be able to accept new challenges');
}

// Make functions available globally for console debugging
(window as any).diagnoseAcceptanceIssue = diagnoseAcceptanceIssue;
(window as any).fixAcceptanceState = fixAcceptanceState;
(window as any).createTestCompletedChallenge = createTestCompletedChallenge;
