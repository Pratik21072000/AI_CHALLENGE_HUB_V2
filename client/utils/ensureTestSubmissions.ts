// Utility to ensure test submissions exist in localStorage for testing manager review functionality

export const ensureTestSubmissions = (): boolean => {
  try {
    const submissions = JSON.parse(localStorage.getItem('challengeHub_submissions') || '[]');
    const challenges = JSON.parse(localStorage.getItem('challengeHub_challenges') || '[]');
    
    // Only add test data if no submissions exist and we have challenges
    if (submissions.length === 0 && challenges.length > 0) {
      const testSubmissions = [
        {
          id: `sub_test_1_${Date.now()}`,
          username: 'employee01',
          challengeId: challenges[0].id,
          challenge_id: challenges[0].id,
          shortDescription: 'Implemented the e-commerce API integration with shopping cart functionality.',
          description: 'Implemented the e-commerce API integration with shopping cart functionality.',
          technologies: 'JavaScript, Node.js, Express, React',
          sourceCodeUrl: 'https://github.com/example/ecommerce-api',
          hostedAppUrl: 'https://my-ecommerce-demo.vercel.app',
          submitted: true,
          status: 'Under Review',
          submittedAt: new Date().toISOString(),
          submitted_at: new Date().toISOString()
        },
        {
          id: `sub_test_2_${Date.now()}`,
          username: 'employee02',
          challengeId: challenges[0].id,
          challenge_id: challenges[0].id,
          shortDescription: 'Created a responsive product catalog with search and filter capabilities.',
          description: 'Created a responsive product catalog with search and filter capabilities.',
          technologies: 'React, TypeScript, Tailwind CSS',
          sourceCodeUrl: 'https://github.com/example/product-catalog',
          hostedAppUrl: 'https://product-catalog-demo.netlify.app',
          submitted: true,
          status: 'Pending Review',
          submittedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
          submitted_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
        }
      ];

      // Save test submissions
      localStorage.setItem('challengeHub_submissions', JSON.stringify(testSubmissions));
      console.log('✅ Added test submissions for manager review testing:', testSubmissions.length);
      
      // Also add corresponding acceptances
      const acceptances = JSON.parse(localStorage.getItem('challengeHub_acceptances') || '[]');
      const testAcceptances = [
        {
          id: `acc_test_1_${Date.now()}`,
          challengeId: challenges[0].id,
          username: 'employee01',
          status: 'Submitted',
          acceptedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
          committedDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString() // 5 days from now
        },
        {
          id: `acc_test_2_${Date.now()}`,
          challengeId: challenges[0].id,
          username: 'employee02',
          status: 'Submitted',
          acceptedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days ago
          committedDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString() // 2 days from now
        }
      ];
      
      const updatedAcceptances = [...acceptances, ...testAcceptances];
      localStorage.setItem('challengeHub_acceptances', JSON.stringify(updatedAcceptances));
      console.log('✅ Added test acceptances for manager review testing:', testAcceptances.length);
      
      return true;
    }
    
    return false;
  } catch (error) {
    console.error('❌ Error ensuring test submissions:', error);
    return false;
  }
};
