/**
 * Debug utility specifically for employee02 React Dashboard Builder issue
 */

export function debugEmployee02Challenge(): void {
  console.log('🔍 Debugging Employee02 React Dashboard Builder Challenge');
  console.log('=' .repeat(60));

  // Get all data from localStorage
  const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
  const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
  const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');

  const username = 'employee02';
  const challengeId = 'ch001'; // React Dashboard Builder

  console.log('📊 All Data Counts:');
  console.log('  Acceptances:', acceptances.length);
  console.log('  Submissions:', submissions.length);
  console.log('  Reviews:', reviews.length);

  // Find employee02 data
  const userAcceptances = acceptances.filter((acc: any) => acc.username === username);
  const userSubmissions = submissions.filter((sub: any) => sub.username === username);
  const userReviews = reviews.filter((rev: any) => rev.username === username);

  console.log('👤 Employee02 Data:');
  console.log('  Acceptances:', userAcceptances.length);
  console.log('  Submissions:', userSubmissions.length);
  console.log('  Reviews:', userReviews.length);

  // Find specific challenge data
  const acceptance = acceptances.find((acc: any) => acc.username === username && acc.challengeId === challengeId);
  const submission = submissions.find((sub: any) => sub.username === username && sub.challengeId === challengeId);
  
  // Try multiple review lookup methods
  const review1 = reviews.find((rev: any) => rev.username === username && rev.challengeId === challengeId);
  const review2 = reviews.find((rev: any) => rev.submissionId === `${username}-${challengeId}`);
  const review3 = reviews.find((rev: any) => rev.submissionId === submission?.id);

  console.log('🎯 Specific Challenge Data (ch001):');
  console.log('  Acceptance:', acceptance);
  console.log('  Submission:', submission);
  console.log('  Review (method 1 - username/challengeId):', review1);
  console.log('  Review (method 2 - submissionId):', review2);
  console.log('  Review (method 3 - submission.id):', review3);

  // Show all reviews to see what's available
  console.log('📋 All Reviews:');
  reviews.forEach((review: any, index: number) => {
    console.log(`  Review ${index + 1}:`, {
      id: review.id,
      submissionId: review.submissionId,
      challengeId: review.challengeId,
      username: review.username,
      status: review.status,
      pointsAwarded: review.pointsAwarded
    });
  });

  // Show all acceptances for employee02
  console.log('📋 Employee02 Acceptances:');
  userAcceptances.forEach((acc: any, index: number) => {
    console.log(`  Acceptance ${index + 1}:`, {
      id: acc.id,
      challengeId: acc.challengeId,
      status: acc.status,
      acceptedAt: acc.acceptedAt
    });
  });
}

export function forceFixEmployee02Challenge(): void {
  console.log('🔧 Force-fixing Employee02 React Dashboard Builder Challenge');
  
  const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
  const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');
  
  const username = 'employee02';
  const challengeId = 'ch001';
  
  // Find the acceptance
  const acceptanceIndex = acceptances.findIndex((acc: any) => 
    acc.username === username && acc.challengeId === challengeId
  );
  
  if (acceptanceIndex === -1) {
    console.log('❌ No acceptance found for employee02/ch001');
    return;
  }

  // Find any review that might be related
  const review = reviews.find((rev: any) => 
    (rev.username === username && rev.challengeId === challengeId) ||
    rev.submissionId?.includes(username) ||
    rev.submissionId?.includes(challengeId) ||
    (rev.pointsAwarded && rev.pointsAwarded > 0)
  );

  if (review) {
    console.log('✅ Found review:', review);
    
    // Force update acceptance status to Approved
    acceptances[acceptanceIndex].status = 'Approved';
    localStorage.setItem('challengeHub_acceptances', JSON.stringify(acceptances));
    
    console.log('✅ Updated acceptance status to Approved');
    
    // Trigger multiple refresh events
    window.dispatchEvent(new CustomEvent('challengeHub:acceptanceChanged'));
    window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));
    window.dispatchEvent(new CustomEvent('challengeHub:reviewChanged'));
    
    console.log('✅ Triggered refresh events');
    
    // Force page reload after a short delay
    setTimeout(() => {
      console.log('🔄 Reloading page to ensure changes take effect...');
      window.location.reload();
    }, 1000);
    
  } else {
    console.log('❌ No review found for employee02');
  }
}

// Make functions globally available
(window as any).debugEmployee02Challenge = debugEmployee02Challenge;
(window as any).forceFixEmployee02Challenge = forceFixEmployee02Challenge;
