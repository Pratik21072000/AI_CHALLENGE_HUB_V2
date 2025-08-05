/**
 * Data migration utilities for handling submission ID format changes
 */

export const clearOldSubmissionData = () => {
  console.log('🧹 Clearing old submission data...');
  localStorage.removeItem('challengeHub_submissions');
  localStorage.removeItem('challengeHub_reviews');
  console.log('✅ Old submission data cleared');
};

export const isOldSubmissionFormat = (submissionId: string): boolean => {
  return submissionId && !submissionId.startsWith('sub') && submissionId.includes('-ch');
};

export const checkForOldDataAndRefresh = () => {
  const submissions = localStorage.getItem('challengeHub_submissions');
  if (submissions) {
    try {
      const parsed = JSON.parse(submissions);
      const hasOldFormat = parsed.some((sub: any) => isOldSubmissionFormat(sub.id));

      if (hasOldFormat) {
        console.log('🔄 Detected old data format, clearing and refreshing...');
        clearOldSubmissionData();
        window.location.reload();
        return true;
      }
    } catch (error) {
      console.error('Error checking old data format:', error);
    }
  }
  return false;
};

// Add manual migration function to window for debugging
if (typeof window !== 'undefined') {
  (window as any).fixSubmissionData = () => {
    console.log('🔧 Manual submission data fix triggered');
    clearOldSubmissionData();
    window.location.reload();
  };
}
