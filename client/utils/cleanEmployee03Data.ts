// Clean up any corrupted data for Employee 03 to ensure fresh start

export function cleanEmployee03Data() {
  console.log('🧹 Cleaning Employee 03 data for fresh start...');

  // Clean acceptances
  const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
  const cleanAcceptances = acceptances.filter((acc: any) => acc.username !== 'employee03');
  localStorage.setItem('challengeHub_acceptances', JSON.stringify(cleanAcceptances));

  // Clean submissions  
  const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
  const cleanSubmissions = submissions.filter((sub: any) => sub.username !== 'employee03');
  localStorage.setItem('challengeHub_submissions', JSON.stringify(cleanSubmissions));

  // Clean reviews
  const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');
  const cleanReviews = reviews.filter((rev: any) => rev.username !== 'employee03');
  localStorage.setItem('challengeHub_reviews', JSON.stringify(cleanReviews));

  console.log('✅ Employee 03 data cleaned - fresh start enabled');

  // Trigger data refresh events
  window.dispatchEvent(new CustomEvent('challengeHub:acceptanceChanged'));
  window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));
}

// Auto-run once to clean up existing corrupted data
if (typeof window !== 'undefined') {
  // Only run if we detect the user is employee03
  const userStr = localStorage.getItem('challengeHub_user');
  if (userStr) {
    try {
      const user = JSON.parse(userStr);
      if (user.username === 'employee03') {
        console.log('🎯 Employee 03 detected - running data cleanup');
        cleanEmployee03Data();
      }
    } catch (error) {
      console.error('Error checking user for cleanup:', error);
    }
  }

  // Make function available globally for manual cleanup if needed
  (window as any).cleanEmployee03Data = cleanEmployee03Data;
}
