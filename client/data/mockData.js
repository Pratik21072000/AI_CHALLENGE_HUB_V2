import { CHALLENGE_STATUS, createChallenge, createUser } from '@shared/types';

export const mockChallenges = [
  createChallenge({
    id: 'ch001',
    title: 'React Dashboard Builder',
    description: 'Build a comprehensive admin dashboard using React, TypeScript, and Tailwind CSS with data visualization components.',
    fullDescription: 'Create a modern, responsive admin dashboard that showcases key business metrics through interactive charts and graphs. The dashboard should include user management, analytics overview, and real-time data updates.',
    expectedOutcome: 'A fully functional admin dashboard with at least 5 different chart types, user authentication, and responsive design that works across all device sizes.',
    tags: ['React', 'TypeScript', 'Tailwind CSS', 'Chart.js'],
    status: CHALLENGE_STATUS.OPEN,
    points: 1200,
    penaltyPoints: 100,
    deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 14 days from now
    createdBy: 'Sarah Wilson',
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
    lastUpdated: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() // 1 day ago
  }),
  createChallenge({
    id: 'ch004',
    title: 'Test Challenge by John Doe',
    description: 'This is a test challenge created by John Doe to test edit/delete functionality.',
    fullDescription: 'This challenge is specifically for testing the edit and delete buttons visibility.',
    expectedOutcome: 'Edit and delete buttons should be visible for the creator.',
    tags: ['Testing', 'Frontend'],
    status: CHALLENGE_STATUS.OPEN,
    points: 500,
    penaltyPoints: 50,
    deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 7 days from now
    createdBy: 'John Doe',
    createdAt: new Date().toISOString(),
    lastUpdated: new Date().toISOString()
  }),
  createChallenge({
    id: 'ch002',
    title: 'E-commerce API Integration',
    description: 'Integrate with a third-party e-commerce API to create a product catalog with shopping cart functionality.',
    fullDescription: 'Build a complete e-commerce interface that connects to external APIs for product data, implements shopping cart functionality, and handles checkout processes.',
    expectedOutcome: 'A working e-commerce site with product listing, search functionality, cart management, and mock payment processing.',
    tags: ['API Integration', 'JavaScript', 'Node.js', 'Express'],
    status: CHALLENGE_STATUS.OPEN,
    points: 1500,
    penaltyPoints: 150,
    deadline: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 21 days from now
    createdBy: 'Sarah Wilson',
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
    lastUpdated: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString() // 12 hours ago
  }),
];

export const mockAcceptances = [
  {
    id: 'acc_001',
    username: 'employee01',
    challengeId: 'ch001',
    challenge_id: 'ch001',
    status: 'Accepted',
    committedDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    committed_date: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    acceptedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    accepted_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'acc_002',
    username: 'employee02',
    challengeId: 'ch001',
    challenge_id: 'ch001',
    status: 'Submitted',
    committedDate: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    committed_date: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    acceptedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    accepted_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'acc_003',
    username: 'employee03',
    challengeId: 'ch002',
    challenge_id: 'ch002',
    status: 'Accepted',
    committedDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    committed_date: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    acceptedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    accepted_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'acc_004',
    username: 'employee01',
    challengeId: 'ch002',
    challenge_id: 'ch002',
    status: 'Under Review',
    committedDate: new Date(Date.now() + 18 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    committed_date: new Date(Date.now() + 18 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    acceptedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    accepted_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString()
  }
];

export const mockUsers = [
  createUser({
    id: '1',
    name: 'Alex Rodriguez',
    email: 'alex.rodriguez@company.com',
    department: 'Engineering',
    totalPoints: 2150,
    badges: ['Innovation Champion', 'Code Master', 'Team Player']
  }),
  createUser({
    id: '2',
    name: 'Lisa Thompson',
    email: 'lisa.thompson@company.com',
    department: 'Engineering',
    totalPoints: 1890,
    badges: ['Problem Solver', 'Quality Expert']
  }),
  createUser({
    id: '3',
    name: 'David Kim',
    email: 'david.kim@company.com',
    department: 'Product',
    totalPoints: 1650,
    badges: ['Innovation Champion', 'Blockchain Expert']
  }),
  createUser({
    id: '4',
    name: 'Sarah Johnson',
    email: 'sarah.johnson@company.com',
    department: 'Design',
    totalPoints: 1420,
    badges: ['UI/UX Expert', 'Creative Thinker']
  }),
  createUser({
    id: '5',
    name: 'John Doe',
    email: 'john.doe@company.com',
    department: 'Engineering',
    totalPoints: 1250,
    badges: ['Team Player']
  })
];
