import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import {
  getAllChallenges,
  getChallengeById,
  createChallenge,
  acceptChallenge,
  getUserAcceptances,
  getChallengeAcceptances,
  withdrawChallenge,
  getChallengeAcceptanceStatus
} from "./routes/challenges";
import {
  getAllSubmissions,
  getSubmissionById,
  submitSolution,
  getAllReviews,
  reviewSubmission,
  getUserSubmissions,
  getChallengeSubmissions,
  getAuditLog
} from "./routes/submissions";
import {
  getUserData,
  getAllUsers
} from "./routes/users";
import { mssqlRouter, initializeMSSQL } from "./routes/mssql";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Health check routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);

  // Challenge routes
  app.get("/api/challenges", getAllChallenges);
  app.get("/api/challenges/:id", getChallengeById);
  app.get("/api/challenges/:id/acceptance-status", getChallengeAcceptanceStatus);
  app.post("/api/challenges", createChallenge);
  app.post("/api/challenges/accept", acceptChallenge);
  app.get("/api/challenges/acceptances/:username", getUserAcceptances);
  app.get("/api/challenges/:id/acceptances", getChallengeAcceptances);
  app.delete("/api/challenges/accept/:id", withdrawChallenge);

  // Submission routes
  app.get("/api/submissions", getAllSubmissions);
  app.get("/api/submissions/:id", getSubmissionById);
  app.post("/api/submissions", submitSolution);
  app.get("/api/submissions/reviews", getAllReviews);
  app.patch("/api/submissions/:id/review", reviewSubmission);
  app.get("/api/submissions/user/:username", getUserSubmissions);
  app.get("/api/submissions/challenge/:challengeId", getChallengeSubmissions);
  app.get("/api/submissions/audit/:challengeId", getAuditLog);

  // User routes
  app.get("/api/users/:username", getUserData);
  app.get("/api/users", getAllUsers);

  // MSSQL API routes
  app.use("/api/mssql", mssqlRouter);

  // Initialize MSSQL connection if environment variables are available
  if (process.env.MSSQL_SERVER && process.env.MSSQL_USER && process.env.MSSQL_PASSWORD && process.env.MSSQL_DATABASE) {
    console.log('🔄 Initializing MSSQL connection...');
    try {
      initializeMSSQL({
        server: process.env.MSSQL_SERVER,
        port: parseInt(process.env.MSSQL_PORT || '1433'),
        user: process.env.MSSQL_USER,
        password: process.env.MSSQL_PASSWORD,
        database: process.env.MSSQL_DATABASE
      });
      console.log('✅ MSSQL connection initialized');
    } catch (error) {
      console.error('❌ MSSQL initialization failed:', error);
    }
  } else {
    console.log('⚠️ MSSQL environment variables not found - MSSQL features disabled');
  }

  return app;
}
