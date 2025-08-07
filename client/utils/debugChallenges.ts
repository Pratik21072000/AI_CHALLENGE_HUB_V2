/**
 * Debug utility to check current challenge state
 */

export function debugCurrentChallenges() {
  console.log('🔍 Debug: Current Challenges State');
  
  // Check localStorage
  const storedChallenges = localStorage.getItem('challengeHub_challenges');
  console.log('📦 localStorage challenges:', storedChallenges);
  
  if (storedChallenges) {
    try {
      const parsed = JSON.parse(storedChallenges);
      console.log('📋 Parsed challenges:', parsed.map((c: any) => ({ id: c.id, title: c.title })));
      
      // Check if ch003 exists
      const ch003 = parsed.find((c: any) => c.id === 'ch003');
      if (ch003) {
        console.log('❌ Challenge ch003 still exists in localStorage:', ch003.title);
      } else {
        console.log('✅ Challenge ch003 not found in localStorage');
      }
    } catch (e) {
      console.error('❌ Error parsing localStorage challenges:', e);
    }
  } else {
    console.log('⚠️ No challenges in localStorage');
  }
  
  return {
    hasLocalStorage: !!storedChallenges,
    challenges: storedChallenges ? JSON.parse(storedChallenges) : null
  };
}

export function clearSpecificChallenge(challengeId: string) {
  console.log(`🗑️ Clearing challenge ${challengeId} from localStorage`);
  
  const storedChallenges = localStorage.getItem('challengeHub_challenges');
  if (storedChallenges) {
    try {
      const parsed = JSON.parse(storedChallenges);
      const filtered = parsed.filter((c: any) => c.id !== challengeId);
      
      localStorage.setItem('challengeHub_challenges', JSON.stringify(filtered));
      console.log(`✅ Removed ${challengeId} from localStorage. Remaining:`, filtered.length);
      
      // Force refresh
      window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));
      window.dispatchEvent(new CustomEvent('challengeHub:forceRefresh'));
      
      return true;
    } catch (e) {
      console.error('❌ Error removing challenge:', e);
      return false;
    }
  }
  
  return false;
}

// Make functions available globally for console debugging
if (typeof window !== 'undefined') {
  (window as any).debugCurrentChallenges = debugCurrentChallenges;
  (window as any).clearSpecificChallenge = clearSpecificChallenge;
}
