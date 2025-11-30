import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo.js";
import {
  getAllChallenges,
  getChallengeById,
  createChallenge,
  acceptChallenge,
  getUserAcceptances,
  getChallengeAcceptances,
  withdrawChallenge,
  getChallengeAcceptanceStatus
} from "./routes/challenges.js";
import {
  getAllSubmissions,
  getSubmissionById,
  submitSolution,
  getAllReviews,
  reviewSubmission,
  getUserSubmissions,
  getSubmissionsByChallengeId,
  updateSubmissionStatus
} from "./routes/submissions.js";
import {
  getAllUsers,
  getUserByUsername,
  createUser,
  updateUser
} from "./routes/users.js";
import {
  testMSSQLConnection,
  getAllAcceptancesMSSQL,
  createAcceptanceMSSQL,
  getAllSubmissionsMSSQL,
  createSubmissionMSSQL,
  getAllReviewsMSSQL,
  createReviewMSSQL,
  getAllUsersMSSQL,
  createUserMSSQL
} from "./routes/mssql.js";

const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    service: 'challenge-hub-api'
  });
});

// Demo route
app.get('/api/demo', handleDemo);

// MSSQL routes
app.get('/api/mssql/test', testMSSQLConnection);
app.get('/api/mssql/acceptances', getAllAcceptancesMSSQL);
app.post('/api/mssql/acceptances', createAcceptanceMSSQL);
app.get('/api/mssql/submissions', getAllSubmissionsMSSQL);
app.post('/api/mssql/submissions', createSubmissionMSSQL);
app.post('/api/mssql/submit-solution', createSubmissionMSSQL);
app.get('/api/mssql/reviews', getAllReviewsMSSQL);
app.post('/api/mssql/reviews', createReviewMSSQL);
app.get('/api/mssql/users', getAllUsersMSSQL);
app.post('/api/mssql/users', createUserMSSQL);

// Challenge routes
app.get('/api/challenges', getAllChallenges);
app.get('/api/challenges/:id', getChallengeById);
app.post('/api/challenges', createChallenge);
app.post('/api/challenges/:id/accept', acceptChallenge);
app.get('/api/challenges/:id/acceptances', getChallengeAcceptances);
app.delete('/api/challenges/:id/acceptances/:username', withdrawChallenge);
app.get('/api/challenges/:id/acceptance-status/:username', getChallengeAcceptanceStatus);

// User acceptance routes
app.get('/api/users/:username/acceptances', getUserAcceptances);

// Submission routes
app.get('/api/submissions', getAllSubmissions);
app.get('/api/submissions/:id', getSubmissionById);
app.post('/api/submissions', submitSolution);
app.get('/api/users/:username/submissions', getUserSubmissions);
app.get('/api/challenges/:challengeId/submissions', getSubmissionsByChallengeId);
app.put('/api/submissions/:id/status', updateSubmissionStatus);

// Review routes
app.get('/api/reviews', getAllReviews);
app.post('/api/reviews', reviewSubmission);

// User routes
app.get('/api/users', getAllUsers);
app.get('/api/users/:username', getUserByUsername);
app.post('/api/users', createUser);
app.put('/api/users/:username', updateUser);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: err.message,
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ 
    error: 'Route not found',
    path: req.originalUrl,
    timestamp: new Date().toISOString()
  });
});

// Start server
app.listen(port, () => {
  console.log(`🚀 Challenge Hub API server running on port ${port}`);
  console.log(`📅 Started at: ${new Date().toISOString()}`);
  console.log(`🔗 Health check: http://localhost:${port}/health`);
});

export default app;
