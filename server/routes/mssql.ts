// Challenge Hub MSSQL Routes using Sequelize ORM with Raw SQL
import express from 'express';
import { Sequelize, QueryTypes } from 'sequelize';

const router = express.Router();

// Sequelize MSSQL connection
let sequelize: Sequelize | null = null;

// Initialize Sequelize MSSQL connection
function initializeMSSQL(config: {
  server: string;
  port: number;
  user: string;
  password: string;
  database: string;
}) {
  const connectionString = `mssql://${config.user}:${config.password}@${config.server}:${config.port}/${config.database}`;
  
  sequelize = new Sequelize(connectionString, {
    dialect: 'mssql',
    dialectOptions: {
      options: {
        encrypt: true, // Use encryption for Azure SQL
        trustServerCertificate: true // For self-signed certificates
      }
    },
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000
    },
    logging: (msg) => console.log('🗄️ MSSQL:', msg)
  });

  // Test the connection
  sequelize.authenticate()
    .then(() => {
      console.log('✅ Sequelize MSSQL connection established successfully');
    })
    .catch((err) => {
      console.error('❌ Unable to connect to MSSQL via Sequelize:', err);
    });
}

// Test MSSQL connection
router.get('/test', async (req, res) => {
  try {
    if (!sequelize) {
      return res.status(500).json({ error: 'MSSQL Sequelize not configured' });
    }
    
    const result = await sequelize.query('SELECT 1 as test', { type: QueryTypes.SELECT });
    
    res.json({ 
      status: 'success', 
      message: 'MSSQL Sequelize connection successful',
      data: result
    });
  } catch (error) {
    console.error('MSSQL Sequelize test failed:', error);
    res.status(500).json({ error: 'MSSQL Sequelize connection failed' });
  }
});

// Get user by username
router.get('/users/:username', async (req, res) => {
  try {
    if (!sequelize) {
      return res.status(500).json({ error: 'MSSQL Sequelize not configured' });
    }

    const { username } = req.params;
    
    const result = await sequelize.query(
      'SELECT * FROM users WHERE username = :username',
      {
        replacements: { username },
        type: QueryTypes.SELECT
      }
    );

    res.json(result[0] || null);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// Add points to user
router.post('/users/:username/add-points', async (req, res) => {
  try {
    if (!sequelize) {
      return res.status(500).json({ error: 'MSSQL Sequelize not configured' });
    }

    const { username } = req.params;
    const { points, reason } = req.body;
    
    // Update user points using raw SQL
    await sequelize.query(
      'UPDATE users SET total_points = total_points + :points WHERE username = :username',
      {
        replacements: { points, username },
        type: QueryTypes.UPDATE
      }
    );

    // Get user ID for points history
    const userResult = await sequelize.query(
      'SELECT id FROM users WHERE username = :username',
      {
        replacements: { username },
        type: QueryTypes.SELECT
      }
    );

    if (userResult.length > 0) {
      // Record in points history using raw SQL
      await sequelize.query(
        `INSERT INTO user_points_history (user_id, username, action_type, points_change, reason) 
         VALUES (:userId, :username, 'points_awarded', :points, :reason)`,
        {
          replacements: { 
            userId: (userResult[0] as any).id,
            username,
            points,
            reason
          },
          type: QueryTypes.INSERT
        }
      );
    }

    res.json({ success: true, message: 'Points added successfully' });
  } catch (error) {
    console.error('Error adding points:', error);
    res.status(500).json({ error: 'Failed to add points' });
  }
});

// Accept challenge
router.post('/accept-challenge', async (req, res) => {
  try {
    if (!sequelize) {
      return res.status(500).json({ error: 'MSSQL Sequelize not configured' });
    }

    const { username, challengeId, committedDate } = req.body;

    // Get user ID using raw SQL
    const userResult = await sequelize.query(
      'SELECT id FROM users WHERE username = :username',
      {
        replacements: { username },
        type: QueryTypes.SELECT
      }
    );

    if (userResult.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userId = (userResult[0] as any).id;

    // Check for existing active challenges using raw SQL
    const activeResult = await sequelize.query(
      `SELECT COUNT(*) as count FROM challenge_acceptances 
       WHERE username = :username AND status IN ('Accepted', 'Submitted', 'Pending Review', 'Under Review')`,
      {
        replacements: { username },
        type: QueryTypes.SELECT
      }
    );

    if ((activeResult[0] as any).count > 0) {
      return res.status(400).json({ error: 'User already has an active challenge' });
    }

    // Insert new acceptance using raw SQL
    const insertResult = await sequelize.query(
      `INSERT INTO challenge_acceptances (user_id, username, challenge_id, committed_date, status, accepted_at) 
       OUTPUT INSERTED.id
       VALUES (:userId, :username, :challengeId, :committedDate, 'Accepted', GETDATE())`,
      {
        replacements: { 
          userId,
          username,
          challengeId,
          committedDate: new Date(committedDate)
        },
        type: QueryTypes.INSERT
      }
    );

    // Fetch and return the created acceptance using raw SQL
    const result = await sequelize.query(
      'SELECT * FROM challenge_acceptances WHERE id = :id',
      {
        replacements: { id: (insertResult[0] as any).id },
        type: QueryTypes.SELECT
      }
    );

    res.json(result[0]);
  } catch (error) {
    console.error('Error accepting challenge:', error);
    res.status(500).json({ error: 'Failed to accept challenge' });
  }
});

// Get user acceptances
router.get('/acceptances/:username', async (req, res) => {
  try {
    if (!sequelize) {
      return res.status(500).json({ error: 'MSSQL Sequelize not configured' });
    }

    const { username } = req.params;
    
    const result = await sequelize.query(
      'SELECT * FROM challenge_acceptances WHERE username = :username ORDER BY accepted_at DESC',
      {
        replacements: { username },
        type: QueryTypes.SELECT
      }
    );

    res.json(result);
  } catch (error) {
    console.error('Error fetching acceptances:', error);
    res.status(500).json({ error: 'Failed to fetch acceptances' });
  }
});

// Submit solution
router.post('/submit-solution', async (req, res) => {
  try {
    if (!sequelize) {
      return res.status(500).json({ error: 'MSSQL Sequelize not configured' });
    }

    const { username, challengeId, description, technologies, sourceCodeUrl, hostedAppUrl } = req.body;

    // Get user ID using raw SQL
    const userResult = await sequelize.query(
      'SELECT id FROM users WHERE username = :username',
      {
        replacements: { username },
        type: QueryTypes.SELECT
      }
    );

    if (userResult.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userId = (userResult[0] as any).id;

    // Get acceptance ID using raw SQL
    const acceptanceResult = await sequelize.query(
      'SELECT id FROM challenge_acceptances WHERE username = :username AND challenge_id = :challengeId',
      {
        replacements: { username, challengeId },
        type: QueryTypes.SELECT
      }
    );

    if (acceptanceResult.length === 0) {
      return res.status(404).json({ error: 'Challenge acceptance not found' });
    }

    // Insert submission using raw SQL
    const insertResult = await sequelize.query(
      `INSERT INTO submissions (
        user_id, username, challenge_id, acceptance_id, description, 
        technologies, source_code_url, hosted_app_url, status, submitted_at
      ) OUTPUT INSERTED.id VALUES (
        :userId, :username, :challengeId, :acceptanceId, :description, 
        :technologies, :sourceCodeUrl, :hostedAppUrl, 'Submitted', GETDATE()
      )`,
      {
        replacements: { 
          userId,
          username,
          challengeId,
          acceptanceId: (acceptanceResult[0] as any).id,
          description,
          technologies,
          sourceCodeUrl,
          hostedAppUrl
        },
        type: QueryTypes.INSERT
      }
    );

    // Fetch and return the created submission using raw SQL
    const result = await sequelize.query(
      'SELECT * FROM submissions WHERE id = :id',
      {
        replacements: { id: (insertResult[0] as any).id },
        type: QueryTypes.SELECT
      }
    );

    res.json(result[0]);
  } catch (error) {
    console.error('Error submitting solution:', error);
    res.status(500).json({ error: 'Failed to submit solution' });
  }
});

// Get all acceptances
router.get('/acceptances', async (req, res) => {
  try {
    if (!sequelize) {
      return res.status(500).json({ error: 'MSSQL Sequelize not configured' });
    }

    const result = await sequelize.query(
      'SELECT * FROM challenge_acceptances ORDER BY accepted_at DESC',
      { type: QueryTypes.SELECT }
    );

    res.json(result);
  } catch (error) {
    console.error('Error fetching acceptances:', error);
    res.status(500).json({ error: 'Failed to fetch acceptances' });
  }
});

// Update acceptance status
router.put('/acceptances/:username/:challengeId', async (req, res) => {
  try {
    if (!sequelize) {
      return res.status(500).json({ error: 'MSSQL Sequelize not configured' });
    }

    const { username, challengeId } = req.params;
    const { status } = req.body;

    await sequelize.query(
      'UPDATE challenge_acceptances SET status = :status, updated_at = GETDATE() WHERE username = :username AND challenge_id = :challengeId',
      {
        replacements: { status, username, challengeId },
        type: QueryTypes.UPDATE
      }
    );

    res.json({ success: true, message: 'Status updated successfully' });
  } catch (error) {
    console.error('Error updating acceptance status:', error);
    res.status(500).json({ error: 'Failed to update status' });
  }
});

// Get all submissions
router.get('/submissions', async (req, res) => {
  try {
    if (!sequelize) {
      return res.status(500).json({ error: 'MSSQL Sequelize not configured' });
    }

    const result = await sequelize.query(
      'SELECT * FROM submissions ORDER BY submitted_at DESC',
      { type: QueryTypes.SELECT }
    );

    res.json(result);
  } catch (error) {
    console.error('Error fetching submissions:', error);
    res.status(500).json({ error: 'Failed to fetch submissions' });
  }
});

// Get all reviews
router.get('/reviews', async (req, res) => {
  try {
    if (!sequelize) {
      return res.status(500).json({ error: 'MSSQL Sequelize not configured' });
    }

    const result = await sequelize.query(
      'SELECT * FROM submission_reviews ORDER BY reviewed_at DESC',
      { type: QueryTypes.SELECT }
    );

    res.json(result);
  } catch (error) {
    console.error('Error fetching reviews:', error);
    res.status(500).json({ error: 'Failed to fetch reviews' });
  }
});

// Add review
router.post('/reviews', async (req, res) => {
  try {
    if (!sequelize) {
      return res.status(500).json({ error: 'MSSQL Sequelize not configured' });
    }

    const { submissionId, status, reviewComment, pointsAwarded, reviewedBy } = req.body;

    const insertResult = await sequelize.query(
      `INSERT INTO submission_reviews (
        submission_id, status, review_comment, points_awarded, reviewed_by, reviewed_at
      ) OUTPUT INSERTED.id VALUES (
        :submissionId, :status, :reviewComment, :pointsAwarded, :reviewedBy, GETDATE()
      )`,
      {
        replacements: { 
          submissionId,
          status,
          reviewComment,
          pointsAwarded,
          reviewedBy
        },
        type: QueryTypes.INSERT
      }
    );

    // Fetch and return the created review using raw SQL
    const result = await sequelize.query(
      'SELECT * FROM submission_reviews WHERE id = :id',
      {
        replacements: { id: (insertResult[0] as any).id },
        type: QueryTypes.SELECT
      }
    );

    res.json(result[0]);
  } catch (error) {
    console.error('Error adding review:', error);
    res.status(500).json({ error: 'Failed to add review' });
  }
});

// Get audit logs
router.get('/audit-logs', async (req, res) => {
  try {
    if (!sequelize) {
      return res.status(500).json({ error: 'MSSQL Sequelize not configured' });
    }

    const result = await sequelize.query(
      'SELECT * FROM audit_logs ORDER BY timestamp DESC',
      { type: QueryTypes.SELECT }
    );

    res.json(result);
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
});

// Add audit log
router.post('/audit-logs', async (req, res) => {
  try {
    if (!sequelize) {
      return res.status(500).json({ error: 'MSSQL Sequelize not configured' });
    }

    const { challengeId, challengeTitle, employeeName, employeeUsername, action, reviewerName, reviewerUsername, comments, reason, pointsAwarded } = req.body;

    const insertResult = await sequelize.query(
      `INSERT INTO audit_logs (
        challenge_id, challenge_title, employee_name, employee_username, action,
        reviewer_name, reviewer_username, comments, reason, points_awarded, timestamp
      ) OUTPUT INSERTED.id VALUES (
        :challengeId, :challengeTitle, :employeeName, :employeeUsername, :action,
        :reviewerName, :reviewerUsername, :comments, :reason, :pointsAwarded, GETDATE()
      )`,
      {
        replacements: {
          challengeId, challengeTitle, employeeName, employeeUsername, action,
          reviewerName, reviewerUsername, comments, reason, pointsAwarded
        },
        type: QueryTypes.INSERT
      }
    );

    // Fetch and return the created audit log
    const result = await sequelize.query(
      'SELECT * FROM audit_logs WHERE id = :id',
      {
        replacements: { id: (insertResult[0] as any).id },
        type: QueryTypes.SELECT
      }
    );

    res.json(result[0]);
  } catch (error) {
    console.error('Error adding audit log:', error);
    res.status(500).json({ error: 'Failed to add audit log' });
  }
});

// Cleanup challenge related data
router.delete('/cleanup-challenge', async (req, res) => {
  try {
    if (!sequelize) {
      return res.status(500).json({ error: 'MSSQL Sequelize not configured' });
    }

    const { challengeId } = req.body;

    // Clean up in correct order due to foreign key constraints
    await sequelize.query('DELETE FROM audit_logs WHERE challenge_id = :challengeId', {
      replacements: { challengeId },
      type: QueryTypes.DELETE
    });
    await sequelize.query('DELETE FROM submission_reviews WHERE submission_id IN (SELECT id FROM submissions WHERE challenge_id = :challengeId)', {
      replacements: { challengeId },
      type: QueryTypes.DELETE
    });
    await sequelize.query('DELETE FROM submissions WHERE challenge_id = :challengeId', {
      replacements: { challengeId },
      type: QueryTypes.DELETE
    });
    await sequelize.query('DELETE FROM challenge_acceptances WHERE challenge_id = :challengeId', {
      replacements: { challengeId },
      type: QueryTypes.DELETE
    });

    res.json({ success: true, message: 'Challenge data cleaned up successfully' });
  } catch (error) {
    console.error('Error cleaning up challenge data:', error);
    res.status(500).json({ error: 'Failed to cleanup challenge data' });
  }
});

// Reset all data (development only)
router.delete('/reset-all', async (req, res) => {
  try {
    if (!sequelize) {
      return res.status(500).json({ error: 'MSSQL Sequelize not configured' });
    }

    // Clear in correct order due to foreign key constraints using raw SQL
    await sequelize.query('DELETE FROM audit_logs', { type: QueryTypes.DELETE });
    await sequelize.query('DELETE FROM submission_reviews', { type: QueryTypes.DELETE });
    await sequelize.query('DELETE FROM submissions', { type: QueryTypes.DELETE });
    await sequelize.query('DELETE FROM challenge_acceptances', { type: QueryTypes.DELETE });
    await sequelize.query('DELETE FROM user_points_history', { type: QueryTypes.DELETE });

    res.json({ success: true, message: 'All data reset successfully' });
  } catch (error) {
    console.error('Error resetting data:', error);
    res.status(500).json({ error: 'Failed to reset data' });
  }
});

// Export router and initialization function
export { router as mssqlRouter, initializeMSSQL };
export default router;
