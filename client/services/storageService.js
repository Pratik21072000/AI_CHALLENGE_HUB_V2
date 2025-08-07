// Storage Service - JavaScript version
import { mssqlStorageService } from './mssqlStorageService';
import { localStorageService } from './localStorageService';

class StorageService {
  constructor() {
    this.STORAGE_KEYS = {
      acceptances: 'challengeHub_acceptances',
      submissions: 'challengeHub_submissions',
      reviews: 'challengeHub_reviews',
      user: 'challengeHub_user'
    };

    this.initialized = false;
  }

  // Initialize storage backend - prioritize localStorage for reliability
  async initialize() {
    if (this.initialized) return;

    console.log('🔄 Initializing storage backend...');

    // Always ensure localStorage is working first
    localStorageService.getStorageSummary();

    // Try to initialize MSSQL as secondary/sync option
    try {
      const mssqlAvailable = await mssqlStorageService.testConnection();
      if (mssqlAvailable) {
        console.log('✅ MSSQL backend available - will use as primary storage');
        this.primaryBackend = 'mssql';
      } else {
        console.log('⚠️ MSSQL backend not available - using localStorage only');
        this.primaryBackend = 'localStorage';
      }
    } catch (error) {
      console.log('⚠️ MSSQL initialization failed - falling back to localStorage:', error.message);
      this.primaryBackend = 'localStorage';
    }

    this.initialized = true;
    console.log(`✅ Storage service initialized with backend: ${this.primaryBackend}`);
  }

  // Check if using MSSQL backend
  isUsingMSSQL() {
    return this.primaryBackend === 'mssql';
  }

  // Get all acceptances
  getAcceptances() {
    try {
      if (this.primaryBackend === 'mssql') {
        // For MSSQL, we'll use localStorage as cache since async operations are complex
        return this.getFromLocalStorage('acceptances');
      }
      return this.getFromLocalStorage('acceptances');
    } catch (error) {
      console.error('Error getting acceptances:', error);
      return [];
    }
  }

  // Get all submissions
  getSubmissions() {
    try {
      if (this.primaryBackend === 'mssql') {
        return this.getFromLocalStorage('submissions');
      }
      return this.getFromLocalStorage('submissions');
    } catch (error) {
      console.error('Error getting submissions:', error);
      return [];
    }
  }

  // Get all reviews
  getReviews() {
    try {
      if (this.primaryBackend === 'mssql') {
        return this.getFromLocalStorage('reviews');
      }
      return this.getFromLocalStorage('reviews');
    } catch (error) {
      console.error('Error getting reviews:', error);
      return [];
    }
  }

  // Store acceptance
  async storeAcceptance(acceptance) {
    try {
      if (this.primaryBackend === 'mssql') {
        await mssqlStorageService.createAcceptance(acceptance);
      }
      // Always store in localStorage as backup/cache
      return localStorageService.storeAcceptance(acceptance);
    } catch (error) {
      console.error('Error storing acceptance:', error);
      // Fallback to localStorage only
      return localStorageService.storeAcceptance(acceptance);
    }
  }

  // Store submission
  async storeSubmission(submission) {
    try {
      if (this.primaryBackend === 'mssql') {
        await mssqlStorageService.createSubmission(submission);
      }
      // Always store in localStorage as backup/cache
      return localStorageService.storeSubmission(submission);
    } catch (error) {
      console.error('Error storing submission:', error);
      // Fallback to localStorage only
      return localStorageService.storeSubmission(submission);
    }
  }

  // Store review
  async storeReview(review) {
    try {
      if (this.primaryBackend === 'mssql') {
        await mssqlStorageService.createReview(review);
      }
      // Always store in localStorage as backup/cache
      return localStorageService.storeReview(review);
    } catch (error) {
      console.error('Error storing review:', error);
      // Fallback to localStorage only
      return localStorageService.storeReview(review);
    }
  }

  // Get user acceptance for specific challenge
  getUserAcceptance(username, challengeId) {
    const acceptances = this.getAcceptances();
    return acceptances.find(acc => 
      acc.username === username && acc.challengeId === challengeId
    ) || null;
  }

  // Check if user has accepted a challenge
  hasUserAcceptedChallenge(username, challengeId) {
    const acceptance = this.getUserAcceptance(username, challengeId);
    const activeStatuses = ['Accepted', 'Submitted', 'Pending Review', 'Under Review'];
    const hasAccepted = acceptance ? activeStatuses.includes(acceptance.status) : false;
    
    console.log(`🔍 hasUserAcceptedChallenge(${username}, ${challengeId}):`, {
      acceptance,
      hasAccepted,
      status: acceptance?.status
    });
    
    return hasAccepted;
  }

  // Check if user can accept new challenge
  canUserAcceptChallenge(username, challengeId) {
    const acceptances = this.getAcceptances();
    // Only these statuses prevent accepting new challenges
    const blockingStatuses = ['Accepted', 'Submitted', 'Pending Review', 'Under Review'];

    const blockingAcceptance = acceptances.find(acc =>
      acc.username === username &&
      acc.challengeId !== challengeId && // Different challenge
      blockingStatuses.includes(acc.status)
    );

    const canAccept = !blockingAcceptance;

    console.log(`🔍 canUserAcceptChallenge(${username}, ${challengeId}):`, {
      canAccept,
      blockingAcceptance,
      allUserAcceptances: acceptances.filter(acc => acc.username === username)
    });

    return canAccept;
  }

  // Alias method for backward compatibility
  canUserAcceptNewChallenge(username) {
    const acceptances = this.getAcceptances();
    const blockingStatuses = ['Accepted', 'Submitted', 'Pending Review', 'Under Review'];

    const hasBlockingAcceptance = acceptances.some(acc =>
      acc.username === username && blockingStatuses.includes(acc.status)
    );

    return !hasBlockingAcceptance;
  }

  // Get user's active challenge
  getUserActiveChallenge(username) {
    const acceptances = this.getAcceptances();
    const activeStatuses = ['Accepted', 'Submitted', 'Pending Review', 'Under Review'];
    
    return acceptances.find(acc =>
      acc.username === username && activeStatuses.includes(acc.status)
    ) || null;
  }

  // Check if challenge status is active
  isChallengeActive(status) {
    const activeStatuses = ['Accepted', 'Submitted', 'Pending Review', 'Under Review'];
    return activeStatuses.includes(status);
  }

  // Get from localStorage helper
  getFromLocalStorage(key) {
    try {
      const storageKey = this.STORAGE_KEYS[key] || key;
      const stored = localStorage.getItem(storageKey);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error(`Error reading ${key} from localStorage:`, error);
      return [];
    }
  }

  // Store to localStorage helper
  storeToLocalStorage(key, data) {
    try {
      const storageKey = this.STORAGE_KEYS[key] || key;
      localStorage.setItem(storageKey, JSON.stringify(data));
      return true;
    } catch (error) {
      console.error(`Error storing ${key} to localStorage:`, error);
      return false;
    }
  }

  // Get storage summary for debugging
  getStorageSummary() {
    const acceptances = this.getAcceptances();
    const submissions = this.getSubmissions();
    const reviews = this.getReviews();

    const summary = {
      backend: this.primaryBackend || 'unknown',
      acceptances: acceptances.length,
      submissions: submissions.length,
      reviews: reviews.length,
      users: [...new Set(acceptances.map(acc => acc.username))],
      challenges: [...new Set(acceptances.map(acc => acc.challengeId))]
    };

    console.log('📊 Storage Summary:', summary);
    return summary;
  }

  // Migrate data to MSSQL
  async migrateToMSSQL() {
    if (this.primaryBackend === 'mssql') {
      console.log('Already using MSSQL backend');
      return;
    }

    try {
      console.log('🔄 Migrating data to MSSQL...');
      
      const acceptances = this.getAcceptances();
      const submissions = this.getSubmissions();
      const reviews = this.getReviews();

      // Migrate acceptances
      for (const acceptance of acceptances) {
        await mssqlStorageService.createAcceptance(acceptance);
      }

      // Migrate submissions
      for (const submission of submissions) {
        await mssqlStorageService.createSubmission(submission);
      }

      // Migrate reviews
      for (const review of reviews) {
        await mssqlStorageService.createReview(review);
      }

      this.primaryBackend = 'mssql';
      console.log('✅ Migration to MSSQL completed');
    } catch (error) {
      console.error('❌ Migration to MSSQL failed:', error);
      throw error;
    }
  }

  // Debug method
  debugSystem() {
    console.group('🔍 Storage Service Debug');
    console.log('Initialized:', this.initialized);
    console.log('Primary Backend:', this.primaryBackend);
    this.getStorageSummary();
    console.groupEnd();
  }
}

// Export singleton instance
export const storageService = new StorageService();
export default storageService;
