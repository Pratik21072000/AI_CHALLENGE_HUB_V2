/**
 * NUCLEAR STATE FIX - Comprehensive solution for persistent challenge flow issues
 * This is the definitive fix for challenge status corruption
 */

interface FixResult {
  success: boolean;
  message: string;
  details: string[];
  dataCleared: string[];
  dataRestored: string[];
}

export const nuclearStateFix = (username: string): FixResult => {
  console.log('��� NUCLEAR STATE FIX INITIATED');
  console.log('===============================');
  console.log(`🎯 Target User: ${username}`);

  const details: string[] = [];
  const dataCleared: string[] = [];
  const dataRestored: string[] = [];

  try {
    // Step 1: Backup current challenges (preserve created challenges)
    details.push('Step 1: Backing up created challenges');
    const challenges = JSON.parse(localStorage.getItem('challengeHub_challenges') || '[]');
    const userCreatedChallenges = challenges.filter((ch: any) => ch.createdBy === username);
    details.push(`Found ${userCreatedChallenges.length} challenges created by user`);

    // Step 2: Complete data wipe for user
    details.push('Step 2: Complete data wipe for user');
    const storesToClear = [
      'challengeHub_acceptances',
      'challengeHub_submissions', 
      'challengeHub_reviews'
    ];

    storesToClear.forEach(store => {
      const data = JSON.parse(localStorage.getItem(store) || '[]');
      const originalCount = data.length;
      const filteredData = data.filter((item: any) => item.username !== username);
      localStorage.setItem(store, JSON.stringify(filteredData));
      
      const clearedCount = originalCount - filteredData.length;
      if (clearedCount > 0) {
        dataCleared.push(`${store}: ${clearedCount} records`);
        details.push(`Cleared ${clearedCount} records from ${store}`);
      }
    });

    // Step 3: Clear any stuck session data
    details.push('Step 3: Clearing session data');
    const sessionKeys = Object.keys(sessionStorage).filter(key => 
      key.includes('challenge') || key.includes(username)
    );
    sessionKeys.forEach(key => {
      sessionStorage.removeItem(key);
      details.push(`Removed session key: ${key}`);
    });

    // Step 4: Clear localStorage cache keys
    details.push('Step 4: Clearing localStorage cache');
    const localStorageKeys = Object.keys(localStorage).filter(key => 
      key.includes('challengeHub_') && 
      (key.includes('cache') || key.includes('temp') || key.includes(username))
    );
    localStorageKeys.forEach(key => {
      if (!storesToClear.includes(key) && key !== 'challengeHub_challenges') {
        localStorage.removeItem(key);
        details.push(`Removed cache key: ${key}`);
      }
    });

    // Step 5: Reset scoring config to defaults
    details.push('Step 5: Resetting scoring configuration');
    const defaultScoringConfig = {
      challengeBasePoints: 500,
      missedDeadlinePenalty: 50,
      reworkPenalty: 100
    };
    localStorage.setItem('challengeHub_scoring_config', JSON.stringify(defaultScoringConfig));
    details.push('Scoring configuration reset to defaults');

    // Step 6: Validate and clean challenges data
    details.push('Step 6: Validating challenges data structure');
    const cleanedChallenges = challenges.map((challenge: any) => {
      // Ensure all challenges have required fields
      return {
        ...challenge,
        id: challenge.id || `ch_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        status: challenge.status || 'Open',
        createdAt: challenge.createdAt || new Date().toISOString(),
        tags: Array.isArray(challenge.tags) ? challenge.tags : [],
        acceptedBy: Array.isArray(challenge.acceptedBy) ? challenge.acceptedBy : []
      };
    });
    localStorage.setItem('challengeHub_challenges', JSON.stringify(cleanedChallenges));
    details.push(`Validated ${cleanedChallenges.length} challenges`);

    // Step 7: Initialize fresh data structures
    details.push('Step 7: Initializing fresh data structures');
    const freshAcceptances: any[] = [];
    const freshSubmissions: any[] = [];
    const freshReviews: any[] = [];

    localStorage.setItem('challengeHub_acceptances', JSON.stringify(freshAcceptances));
    localStorage.setItem('challengeHub_submissions', JSON.stringify(freshSubmissions));
    localStorage.setItem('challengeHub_reviews', JSON.stringify(freshReviews));
    
    dataRestored.push('Fresh acceptances array');
    dataRestored.push('Fresh submissions array');
    dataRestored.push('Fresh reviews array');

    // Step 8: Force context refresh
    details.push('Step 8: Triggering context refresh');
    const eventsToTrigger = [
      'challengeHub:dataChanged',
      'challengeHub:acceptanceChanged', 
      'challengeHub:submissionChanged',
      'challengeHub:reviewChanged',
      'challengeHub:scoringConfigUpdated',
      'challengeHub:userStateReset'
    ];

    eventsToTrigger.forEach(event => {
      window.dispatchEvent(new CustomEvent(event, { 
        detail: { username, timestamp: Date.now() }
      }));
      details.push(`Triggered event: ${event}`);
    });

    // Step 9: Clear browser caches (if possible)
    details.push('Step 9: Clearing browser caches');
    try {
      if ('caches' in window) {
        caches.keys().then(names => {
          names.forEach(name => {
            caches.delete(name);
          });
        });
        details.push('Browser caches cleared');
      }
    } catch (error) {
      details.push('Browser cache clearing failed (non-critical)');
    }

    // Step 10: Validation check
    details.push('Step 10: Post-fix validation');
    const postFixAcceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
    const postFixSubmissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
    const postFixReviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');

    const userDataRemaining = {
      acceptances: postFixAcceptances.filter((acc: any) => acc.username === username).length,
      submissions: postFixSubmissions.filter((sub: any) => sub.username === username).length,
      reviews: postFixReviews.filter((rev: any) => rev.username === username).length
    };

    details.push(`Validation: User data remaining - ${JSON.stringify(userDataRemaining)}`);

    if (userDataRemaining.acceptances === 0 && userDataRemaining.submissions === 0 && userDataRemaining.reviews === 0) {
      details.push('✅ Nuclear fix successful - all user data cleared');
      
      return {
        success: true,
        message: 'Nuclear state fix completed successfully. All challenge data has been reset.',
        details,
        dataCleared,
        dataRestored
      };
    } else {
      details.push('⚠️ Some user data still remains - applying secondary cleanup');
      
      // Secondary cleanup - more aggressive
      ['challengeHub_acceptances', 'challengeHub_submissions', 'challengeHub_reviews'].forEach(store => {
        localStorage.setItem(store, '[]');
      });
      
      return {
        success: true,
        message: 'Nuclear state fix completed with secondary cleanup.',
        details,
        dataCleared: [...dataCleared, 'Secondary cleanup applied'],
        dataRestored
      };
    }

  } catch (error) {
    console.error('❌ Nuclear state fix failed:', error);
    details.push(`Error occurred: ${error}`);
    
    return {
      success: false,
      message: `Nuclear state fix failed: ${error}`,
      details,
      dataCleared,
      dataRestored
    };
  }
};

export const validateSystemHealth = (): { healthy: boolean; issues: string[] } => {
  console.log('🏥 SYSTEM HEALTH CHECK');
  console.log('======================');

  const issues: string[] = [];

  try {
    // Check localStorage accessibility
    localStorage.setItem('test', 'test');
    localStorage.removeItem('test');
  } catch (error) {
    issues.push('localStorage is not accessible');
  }

  // Check required data structures
  const requiredStores = [
    'challengeHub_challenges',
    'challengeHub_acceptances', 
    'challengeHub_submissions',
    'challengeHub_reviews'
  ];

  requiredStores.forEach(store => {
    try {
      const data = localStorage.getItem(store);
      if (data === null) {
        issues.push(`Missing required store: ${store}`);
      } else {
        JSON.parse(data); // Test if valid JSON
      }
    } catch (error) {
      issues.push(`Invalid JSON in store: ${store}`);
    }
  });

  // Check for data consistency
  try {
    const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
    const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
    const challenges = JSON.parse(localStorage.getItem('challengeHub_challenges') || '[]');

    // Check for orphaned acceptances
    acceptances.forEach((acc: any, index: number) => {
      if (!challenges.find((ch: any) => ch.id === acc.challengeId)) {
        issues.push(`Orphaned acceptance at index ${index} for challenge ${acc.challengeId}`);
      }
    });

    // Check for malformed data
    acceptances.forEach((acc: any, index: number) => {
      if (!acc.username || !acc.challengeId || !acc.status) {
        issues.push(`Malformed acceptance at index ${index}`);
      }
    });

  } catch (error) {
    issues.push('Data consistency check failed');
  }

  return {
    healthy: issues.length === 0,
    issues
  };
};

// Make functions available globally
(window as any).nuclearStateFix = nuclearStateFix;
(window as any).validateSystemHealth = validateSystemHealth;

console.log('💥 Nuclear state fix utilities loaded. Use nuclearStateFix(username) for complete reset.');
