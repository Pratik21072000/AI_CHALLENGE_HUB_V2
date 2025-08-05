interface PointsDebugData {
  username: string;
  challengeId: string;
  hasAcceptance: boolean;
  hasSubmission: boolean;
  hasReview: boolean;
  acceptance?: any;
  submission?: any;
  review?: any;
  scoringConfig: any;
  calculatedPoints: number;
  reason: string;
}

export function debugPointsCalculation(username: string, challengeId: string): PointsDebugData {
  // Get all data from localStorage
  const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
  const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
  const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');
  const scoringConfig = JSON.parse(localStorage.getItem('challengeHub_scoring_config') || '{"challengeBasePoints": 500, "missedDeadlinePenalty": 50}');

  // Find user's data for this challenge
  const acceptance = acceptances.find((acc: any) => acc.username === username && acc.challengeId === challengeId);
  const submission = submissions.find((sub: any) => sub.username === username && sub.challengeId === challengeId);
  const review = reviews.find((rev: any) => rev.challengeId === challengeId && (rev.username === username || rev.submissionId === `${username}-${challengeId}`));

  let calculatedPoints = 0;
  let reason = "No points calculated";

  // Calculate points step by step
  if (!acceptance) {
    reason = "No acceptance found - user never accepted this challenge";
  } else if (review?.pointsAwarded !== undefined && review.pointsAwarded !== null) {
    calculatedPoints = review.pointsAwarded;
    reason = `Using manager-awarded points: ${calculatedPoints}`;
  } else if (!submission) {
    reason = "No submission found - challenge accepted but never submitted";
  } else if (!review) {
    reason = "No review found - submission not yet reviewed by manager";
  } else {
    // Calculate based on status
    const basePoints = scoringConfig.challengeBasePoints || 500;
    const penaltyPoints = scoringConfig.missedDeadlinePenalty || 50;
    
    const isLate = submission.submittedAt && acceptance.committedDate && 
                   new Date(submission.submittedAt) > new Date(acceptance.committedDate);
    
    switch (review.status?.toLowerCase()) {
      case 'approved':
        calculatedPoints = isLate ? basePoints - penaltyPoints : basePoints;
        reason = `Approved submission (${isLate ? 'late' : 'on time'}): ${calculatedPoints} points`;
        break;
      case 'rework':
        const reworkPenalty = review.reworkPenalty || 100;
        calculatedPoints = Math.max(0, basePoints - reworkPenalty - (isLate ? penaltyPoints : 0));
        reason = `Rework with ${reworkPenalty} penalty${isLate ? ' + late penalty' : ''}: ${calculatedPoints} points`;
        break;
      case 'rejected':
      case 'denied':
        calculatedPoints = 0;
        reason = "Rejected submission: 0 points";
        break;
      default:
        calculatedPoints = 0;
        reason = `Unknown/pending status (${review.status}): 0 points`;
    }
  }

  const debugData: PointsDebugData = {
    username,
    challengeId,
    hasAcceptance: !!acceptance,
    hasSubmission: !!submission,
    hasReview: !!review,
    acceptance,
    submission,
    review,
    scoringConfig,
    calculatedPoints,
    reason
  };

  console.log(`🔍 Points Debug for ${username} - Challenge ${challengeId}:`, debugData);
  return debugData;
}

export function debugAllUserPoints(username: string): PointsDebugData[] {
  const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
  const userAcceptances = acceptances.filter((acc: any) => acc.username === username);
  
  console.log(`🔍 Debugging points for ${username} across ${userAcceptances.length} accepted challenges:`);
  
  const results = userAcceptances.map((acc: any) => 
    debugPointsCalculation(username, acc.challengeId)
  );

  const totalPoints = results.reduce((sum, result) => sum + result.calculatedPoints, 0);
  console.log(`💰 Total points for ${username}: ${totalPoints}`);
  
  return results;
}

export function createSamplePointsData(username: string): void {
  console.log(`🛠️ Creating sample points data for ${username}...`);
  
  // Check if we have any challenges first
  const challenges = JSON.parse(localStorage.getItem('challengeHub_challenges') || '[]');
  if (challenges.length === 0) {
    console.log('❌ No challenges found. Create a challenge first.');
    return;
  }
  
  const challengeId = challenges[0].id;
  const now = new Date().toISOString();
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  
  // Create acceptance
  const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
  const existingAcceptance = acceptances.find((acc: any) => acc.username === username && acc.challengeId === challengeId);
  
  if (!existingAcceptance) {
    acceptances.push({
      id: `acc_${username}_${challengeId}_${Date.now()}`,
      username,
      challengeId,
      status: 'Accepted',
      committedDate: tomorrow,
      acceptedAt: yesterday
    });
    localStorage.setItem('challengeHub_acceptances', JSON.stringify(acceptances));
    console.log('✅ Created acceptance');
  }
  
  // Create submission
  const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
  const existingSubmission = submissions.find((sub: any) => sub.username === username && sub.challengeId === challengeId);
  
  if (!existingSubmission) {
    submissions.push({
      id: `sub_${username}_${challengeId}_${Date.now()}`,
      username,
      challengeId,
      solutionText: 'Sample solution for testing points calculation',
      submittedAt: now,
      submitted: true
    });
    localStorage.setItem('challengeHub_submissions', JSON.stringify(submissions));
    console.log('✅ Created submission');
  }
  
  // Create review with approved status
  const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');
  const existingReview = reviews.find((rev: any) => rev.challengeId === challengeId && rev.username === username);
  
  if (!existingReview) {
    reviews.push({
      id: `rev_${username}_${challengeId}_${Date.now()}`,
      submissionId: `${username}-${challengeId}`,
      challengeId,
      username,
      status: 'approved',
      pointsAwarded: 500,
      reviewerComment: 'Great work! Sample approved review for testing.',
      reviewedAt: now,
      reviewedBy: 'Manager'
    });
    localStorage.setItem('challengeHub_reviews', JSON.stringify(reviews));
    console.log('✅ Created approved review with 500 points');
  }
  
  // Trigger refresh events
  window.dispatchEvent(new CustomEvent('challengeHub:reviewChanged'));
  window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));
  
  console.log('🎯 Sample data created! Points should now display correctly.');
}

// Make functions available globally for console debugging
(window as any).debugPointsCalculation = debugPointsCalculation;
(window as any).debugAllUserPoints = debugAllUserPoints;
(window as any).createSamplePointsData = createSamplePointsData;
