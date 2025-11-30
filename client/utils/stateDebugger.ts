/**
 * Comprehensive state debugging utility for Dashboard issues
 */

export const debugDashboardState = (username: string) => {
  console.log('🔍 DASHBOARD STATE DEBUG');
  console.log('========================');
  console.log('Username:', username);

  try {
    // 1. Check all localStorage data
    const challenges = JSON.parse(localStorage.getItem('challengeHub_challenges') || '[]');
    const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
    const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
    const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');

    console.log('\n📊 DATA SUMMARY:');
    console.log('Challenges:', challenges.length);
    console.log('Acceptances:', acceptances.length);
    console.log('Submissions:', submissions.length);
    console.log('Reviews:', reviews.length);

    // 2. Check user-specific data
    const userAcceptances = acceptances.filter((acc: any) => acc.username === username);
    const userSubmissions = submissions.filter((sub: any) => sub.username === username);
    const userReviews = reviews.filter((rev: any) => rev.username === username || rev.submissionId?.includes(username));

    console.log('\n👤 USER SPECIFIC DATA:');
    console.log('User Acceptances:', userAcceptances.length);
    console.log('User Submissions:', userSubmissions.length);
    console.log('User Reviews:', userReviews.length);

    // 3. Detailed breakdown
    console.log('\n📝 DETAILED BREAKDOWN:');
    
    if (userAcceptances.length > 0) {
      console.log('User Acceptances Details:');
      userAcceptances.forEach((acc: any, index: number) => {
        console.log(`  ${index + 1}. Challenge: ${acc.challengeId}, Status: ${acc.status}, Date: ${acc.committedDate}`);
      });
    }

    if (userSubmissions.length > 0) {
      console.log('User Submissions Details:');
      userSubmissions.forEach((sub: any, index: number) => {
        console.log(`  ${index + 1}. Challenge: ${sub.challengeId}, Status: ${sub.status}, Submitted: ${sub.submittedAt}`);
      });
    }

    if (userReviews.length > 0) {
      console.log('User Reviews Details:');
      userReviews.forEach((rev: any, index: number) => {
        console.log(`  ${index + 1}. Submission: ${rev.submissionId}, Status: ${rev.status}, Points: ${rev.pointsAwarded || 'Not set'}`);
      });
    }

    // 4. Check point calculations
    console.log('\n💰 POINTS CALCULATION TEST:');
    let totalCalculatedPoints = 0;

    userAcceptances.forEach((acceptance: any) => {
      const submission = userSubmissions.find((sub: any) => sub.challengeId === acceptance.challengeId);
      const review = userReviews.find((rev: any) => rev.submissionId === `${username}-${acceptance.challengeId}`);

      console.log(`\nChallenge ${acceptance.challengeId}:`);
      console.log('  - Acceptance:', !!acceptance);
      console.log('  - Submission:', !!submission);
      console.log('  - Review:', !!review);
      
      if (review) {
        console.log('  - Review Status:', review.status);
        console.log('  - Points Awarded:', review.pointsAwarded);
        
        if (review.pointsAwarded !== undefined && review.pointsAwarded !== null) {
          totalCalculatedPoints += review.pointsAwarded;
          console.log('  - Added to total:', review.pointsAwarded);
        }
      }
    });

    console.log('\n🎯 TOTAL CALCULATED POINTS:', totalCalculatedPoints);

    // 5. Check for data inconsistencies
    console.log('\n⚠️ POTENTIAL ISSUES:');
    let issuesFound = false;

    userAcceptances.forEach((acceptance: any) => {
      const submission = userSubmissions.find((sub: any) => sub.challengeId === acceptance.challengeId);
      const review = userReviews.find((rev: any) => rev.submissionId === `${username}-${acceptance.challengeId}`);

      if (acceptance.status === 'Submitted' && !submission) {
        console.log(`❌ Acceptance marked as submitted but no submission found for challenge ${acceptance.challengeId}`);
        issuesFound = true;
      }

      if (submission && !review) {
        console.log(`⚠️ Submission exists but no review found for challenge ${acceptance.challengeId}`);
        issuesFound = true;
      }

      if (submission && review && review.status === 'Approved' && (review.pointsAwarded === undefined || review.pointsAwarded === null)) {
        console.log(`⚠️ Approved submission but no points awarded for challenge ${acceptance.challengeId}`);
        issuesFound = true;
      }
    });

    if (!issuesFound) {
      console.log('✅ No obvious data inconsistencies found');
    }

    return {
      challenges: challenges.length,
      userAcceptances: userAcceptances.length,
      userSubmissions: userSubmissions.length,
      userReviews: userReviews.length,
      totalPoints: totalCalculatedPoints,
      issuesFound
    };

  } catch (error) {
    console.error('❌ Error during state debugging:', error);
    return null;
  }
};

export const fixCommonStateIssues = (username: string) => {
  console.log('🔧 FIXING COMMON STATE ISSUES');
  console.log('==============================');

  try {
    const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
    const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
    const reviews = JSON.parse(localStorage.getItem('challengeHub_reviews') || '[]');

    let fixesApplied = 0;

    // Fix 1: Ensure submitted acceptances have corresponding submissions
    acceptances.forEach((acceptance: any) => {
      if (acceptance.username === username && acceptance.status === 'Submitted') {
        const hasSubmission = submissions.some((sub: any) => 
          sub.username === username && sub.challengeId === acceptance.challengeId
        );

        if (!hasSubmission) {
          console.log(`🔧 Creating missing submission for challenge ${acceptance.challengeId}`);
          
          const newSubmission = {
            id: `sub_${username}_${acceptance.challengeId}_${Date.now()}`,
            challengeId: acceptance.challengeId,
            username: username,
            shortDescription: 'Auto-generated submission for data consistency',
            technologies: 'Various',
            sourceCodeUrl: 'https://github.com/user/repo',
            hostedAppUrl: '',
            fileName: 'solution.txt',
            fileSize: 1024,
            fileUrl: '',
            submittedAt: new Date().toISOString(),
            status: 'Submitted',
            submitted: true
          };

          submissions.push(newSubmission);
          fixesApplied++;
        }
      }
    });

    // Fix 2: Create sample approved reviews for testing with dynamic points
    const userAcceptances = acceptances.filter((acc: any) => acc.username === username);
    if (userAcceptances.length > 0) {
      // Check if we need sample reviews
      const hasApprovedReviews = reviews.some((rev: any) =>
        rev.username === username && rev.status === 'Approved' && rev.pointsAwarded > 0
      );

      if (!hasApprovedReviews) {
        console.log('🔧 Creating sample approved reviews for testing');

        userAcceptances.slice(0, 2).forEach((acceptance: any, index: number) => {
          const submissionId = `${username}-${acceptance.challengeId}`;

          // Don't create duplicate reviews
          const existingReview = reviews.find((rev: any) => rev.submissionId === submissionId);
          if (!existingReview) {
            const basePoints = 500;
            const pointsAwarded = index === 0 ? basePoints : basePoints - 50; // First on time, second late

            const sampleReview = {
              submissionId: submissionId,
              challengeId: acceptance.challengeId,
              username: username,
              status: 'Approved',
              reviewedBy: 'manager01',
              reviewedAt: new Date().toISOString(),
              reviewComment: `Excellent work! All requirements met. ${index === 0 ? 'Submitted on time.' : 'Submitted late but good quality.'}`,
              pointsAwarded: pointsAwarded,
              submissionDate: new Date().toISOString(),
              commitmentDate: acceptance.committedDate,
              isOnTime: index === 0
            };

            reviews.push(sampleReview);
            fixesApplied++;
          }
        });
      }
    }

    // Save fixes to localStorage
    if (fixesApplied > 0) {
      localStorage.setItem('challengeHub_submissions', JSON.stringify(submissions));
      localStorage.setItem('challengeHub_reviews', JSON.stringify(reviews));
      
      console.log(`✅ Applied ${fixesApplied} fixes to state data`);
      
      // Trigger data refresh events
      window.dispatchEvent(new CustomEvent('challengeHub:dataChanged'));
      window.dispatchEvent(new CustomEvent('challengeHub:scoringConfigUpdated'));
    } else {
      console.log('ℹ️ No fixes needed');
    }

    return fixesApplied;

  } catch (error) {
    console.error('❌ Error fixing state issues:', error);
    return 0;
  }
};

// Make functions available globally for debugging
(window as any).debugDashboardState = debugDashboardState;
(window as any).fixCommonStateIssues = fixCommonStateIssues;

console.log('🛠️ State debugging utilities loaded. Use debugDashboardState(username) and fixCommonStateIssues(username) in console.');
