// Local Storage Service - JavaScript version

class LocalStorageService {
  constructor() {
    this.STORAGE_KEYS = {
      acceptances: 'challengeHub_acceptances',
      submissions: 'challengeHub_submissions', 
      reviews: 'challengeHub_reviews',
      user: 'challengeHub_user',
      challenges: 'challengeHub_challenges'
    };
  }

  // Get all acceptances
  getAcceptances() {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEYS.acceptances);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error getting acceptances from localStorage:', error);
      return [];
    }
  }

  // Store acceptance
  storeAcceptance(acceptance) {
    try {
      const acceptances = this.getAcceptances();
      
      // Check if acceptance already exists and update or add
      const existingIndex = acceptances.findIndex(acc => 
        acc.username === acceptance.username && acc.challengeId === acceptance.challengeId
      );
      
      if (existingIndex >= 0) {
        acceptances[existingIndex] = acceptance;
      } else {
        acceptances.push(acceptance);
      }
      
      localStorage.setItem(this.STORAGE_KEYS.acceptances, JSON.stringify(acceptances));
      return true;
    } catch (error) {
      console.error('Error storing acceptance to localStorage:', error);
      return false;
    }
  }

  // Get all submissions
  getSubmissions() {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEYS.submissions);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error getting submissions from localStorage:', error);
      return [];
    }
  }

  // Store submission
  storeSubmission(submission) {
    try {
      const submissions = this.getSubmissions();
      
      // Check if submission already exists and update or add
      const existingIndex = submissions.findIndex(sub => 
        sub.username === submission.username && sub.challengeId === submission.challengeId
      );
      
      if (existingIndex >= 0) {
        submissions[existingIndex] = submission;
      } else {
        submissions.push(submission);
      }
      
      localStorage.setItem(this.STORAGE_KEYS.submissions, JSON.stringify(submissions));
      return true;
    } catch (error) {
      console.error('Error storing submission to localStorage:', error);
      return false;
    }
  }

  // Get all reviews
  getReviews() {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEYS.reviews);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error getting reviews from localStorage:', error);
      return [];
    }
  }

  // Store review
  storeReview(review) {
    try {
      const reviews = this.getReviews();
      
      // Check if review already exists and update or add
      const existingIndex = reviews.findIndex(rev => 
        rev.submissionId === review.submissionId
      );
      
      if (existingIndex >= 0) {
        reviews[existingIndex] = review;
      } else {
        reviews.push(review);
      }
      
      localStorage.setItem(this.STORAGE_KEYS.reviews, JSON.stringify(reviews));
      return true;
    } catch (error) {
      console.error('Error storing review to localStorage:', error);
      return false;
    }
  }

  // Get user acceptances
  getUserAcceptances(username) {
    const acceptances = this.getAcceptances();
    return acceptances.filter(acc => acc.username === username);
  }

  // Get challenge acceptances
  getChallengeAcceptances(challengeId) {
    const acceptances = this.getAcceptances();
    return acceptances.filter(acc => acc.challengeId === challengeId);
  }

  // Check if user has an active challenge
  hasActiveChallenge(username) {
    const acceptances = this.getAcceptances();
    const blockingStatuses = ['Accepted', 'Submitted', 'Pending Review', 'Under Review'];
    return acceptances.find(acc =>
      acc.username === username && blockingStatuses.includes(acc.status)
    );
  }

  // Get storage summary
  getStorageSummary() {
    const acceptances = this.getAcceptances();
    const submissions = this.getSubmissions();
    const reviews = this.getReviews();

    const summary = {
      acceptances: acceptances.length,
      submissions: submissions.length,
      reviews: reviews.length,
      users: [...new Set(acceptances.map(acc => acc.username))],
      challenges: [...new Set(acceptances.map(acc => acc.challengeId))],
      storageUsed: this.getStorageSize()
    };

    console.log('📊 localStorage Summary:', summary);
    return summary;
  }

  // Calculate storage size
  getStorageSize() {
    let total = 0;
    for (const key in this.STORAGE_KEYS) {
      const item = localStorage.getItem(this.STORAGE_KEYS[key]);
      if (item) {
        total += item.length;
      }
    }
    return `${(total / 1024).toFixed(2)} KB`;
  }

  // Clear all data
  clearAll() {
    try {
      Object.values(this.STORAGE_KEYS).forEach(key => {
        localStorage.removeItem(key);
      });
      console.log('✅ All localStorage data cleared');
      return true;
    } catch (error) {
      console.error('Error clearing localStorage:', error);
      return false;
    }
  }

  // Backup data
  backupData() {
    const backup = {};
    Object.entries(this.STORAGE_KEYS).forEach(([name, key]) => {
      const data = localStorage.getItem(key);
      if (data) {
        backup[name] = JSON.parse(data);
      }
    });
    return backup;
  }

  // Restore data
  restoreData(backup) {
    try {
      Object.entries(backup).forEach(([name, data]) => {
        const key = this.STORAGE_KEYS[name];
        if (key) {
          localStorage.setItem(key, JSON.stringify(data));
        }
      });
      console.log('✅ Data restored from backup');
      return true;
    } catch (error) {
      console.error('Error restoring data:', error);
      return false;
    }
  }
}

// Export singleton instance
export const localStorageService = new LocalStorageService();
export default localStorageService;
