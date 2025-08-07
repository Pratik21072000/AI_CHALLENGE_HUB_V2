// Challenge Hub MSSQL Routes
import express from 'express';
import sql from 'mssql';

const router = express.Router();

// MSSQL connection configuration
let mssqlPool: sql.ConnectionPool | null = null;

// Initialize MSSQL connection pool
function initializeMSSQL(config: {
  server: string;
  port: number;
  user: string;
  password: string;
  database: string;
}) {
  const connectionConfig: sql.config = {
    server: config.server,
    port: config.port,
    user: config.user,
    password: config.password,
    database: config.database,
    options: {
      encrypt: true, // Use encryption for Azure SQL
      trustServerCertificate: true // For self-signed certificates
    },
    pool: {
      max: 10,
      min: 0,
      idleTimeoutMillis: 30000
    }
  };

  mssqlPool = new sql.ConnectionPool(connectionConfig);
  
  mssqlPool.connect((err) => {
    if (err) {
      console.error('❌ Failed to connect to MSSQL:', err);
    } else {
      console.log('✅ Connected to MSSQL database');
    }
  });
}

// Test MSSQL connection
router.get('/test', async (req, res) => {
  try {
    if (!mssqlPool) {
      return res.status(500).json({ error: 'MSSQL not configured' });
    }
    
    const result = await mssqlPool.request().query('SELECT 1 as test');
    
    res.json({ 
      status: 'success', 
      message: 'MSSQL connection successful',
      data: result.recordset
    });
  } catch (error) {
    console.error('MSSQL test failed:', error);
    res.status(500).json({ error: 'MSSQL connection failed' });
  }
});

// Get user by username
router.get('/users/:username', async (req, res) => {
  try {
    if (!mssqlPool) {
      return res.status(500).json({ error: 'MSSQL not configured' });
    }

    const { username } = req.params;
    
    const result = await mssqlPool.request()
      .input('username', sql.VarChar, username)
      .query('SELECT * FROM users WHERE username = @username');

    res.json(result.recordset[0] || null);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// Add points to user
router.post('/users/:username/add-points', async (req, res) => {
  try {
    if (!mssqlPool) {
      return res.status(500).json({ error: 'MSSQL not configured' });
    }

    const { username } = req.params;
    const { points, reason } = req.body;
    
    // Update user points
    await mssqlPool.request()
      .input('points', sql.Int, points)
      .input('username', sql.VarChar, username)
      .query('UPDATE users SET total_points = total_points + @points WHERE username = @username');

    // Get user ID for points history
    const userResult = await mssqlPool.request()
      .input('username', sql.VarChar, username)
      .query('SELECT id FROM users WHERE username = @username');

    if (userResult.recordset.length > 0) {
      // Record in points history
      await mssqlPool.request()
        .input('userId', sql.Int, userResult.recordset[0].id)
        .input('username', sql.VarChar, username)
        .input('points', sql.Int, points)
        .input('reason', sql.VarChar, reason)
        .query(`INSERT INTO user_points_history (user_id, username, action_type, points_change, reason) 
                VALUES (@userId, @username, 'points_awarded', @points, @reason)`);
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
    if (!mssqlPool) {
      return res.status(500).json({ error: 'MSSQL not configured' });
    }

    const { username, challengeId, committedDate } = req.body;

    // Get user ID
    const userResult = await mssqlPool.request()
      .input('username', sql.VarChar, username)
      .query('SELECT id FROM users WHERE username = @username');

    if (userResult.recordset.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userId = userResult.recordset[0].id;

    // Check for existing active challenges
    const activeResult = await mssqlPool.request()
      .input('username', sql.VarChar, username)
      .query(`SELECT COUNT(*) as count FROM challenge_acceptances 
              WHERE username = @username AND status IN ('Accepted', 'Submitted', 'Pending Review', 'Under Review')`);

    if (activeResult.recordset[0].count > 0) {
      return res.status(400).json({ error: 'User already has an active challenge' });
    }

    // Insert new acceptance
    const insertResult = await mssqlPool.request()
      .input('userId', sql.Int, userId)
      .input('username', sql.VarChar, username)
      .input('challengeId', sql.VarChar, challengeId)
      .input('committedDate', sql.DateTime, new Date(committedDate))
      .query(`INSERT INTO challenge_acceptances (user_id, username, challenge_id, committed_date) 
              OUTPUT INSERTED.id
              VALUES (@userId, @username, @challengeId, @committedDate)`);

    // Fetch and return the created acceptance
    const result = await mssqlPool.request()
      .input('id', sql.Int, insertResult.recordset[0].id)
      .query('SELECT * FROM challenge_acceptances WHERE id = @id');

    res.json(result.recordset[0]);
  } catch (error) {
    console.error('Error accepting challenge:', error);
    res.status(500).json({ error: 'Failed to accept challenge' });
  }
});

// Get user acceptances
router.get('/acceptances/:username', async (req, res) => {
  try {
    if (!mssqlPool) {
      return res.status(500).json({ error: 'MSSQL not configured' });
    }

    const { username } = req.params;
    
    const result = await mssqlPool.request()
      .input('username', sql.VarChar, username)
      .query('SELECT * FROM challenge_acceptances WHERE username = @username ORDER BY accepted_at DESC');

    res.json(result.recordset);
  } catch (error) {
    console.error('Error fetching acceptances:', error);
    res.status(500).json({ error: 'Failed to fetch acceptances' });
  }
});

// Submit solution
router.post('/submit-solution', async (req, res) => {
  try {
    if (!mssqlPool) {
      return res.status(500).json({ error: 'MSSQL not configured' });
    }

    const { username, challengeId, description, technologies, sourceCodeUrl, hostedAppUrl } = req.body;

    // Get user ID
    const userResult = await mssqlPool.request()
      .input('username', sql.VarChar, username)
      .query('SELECT id FROM users WHERE username = @username');

    if (userResult.recordset.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userId = userResult.recordset[0].id;

    // Get acceptance ID
    const acceptanceResult = await mssqlPool.request()
      .input('username', sql.VarChar, username)
      .input('challengeId', sql.VarChar, challengeId)
      .query('SELECT id FROM challenge_acceptances WHERE username = @username AND challenge_id = @challengeId');

    if (acceptanceResult.recordset.length === 0) {
      return res.status(404).json({ error: 'Challenge acceptance not found' });
    }

    const insertResult = await mssqlPool.request()
      .input('userId', sql.Int, userId)
      .input('username', sql.VarChar, username)
      .input('challengeId', sql.VarChar, challengeId)
      .input('acceptanceId', sql.Int, acceptanceResult.recordset[0].id)
      .input('description', sql.Text, description)
      .input('technologies', sql.VarChar, technologies)
      .input('sourceCodeUrl', sql.VarChar, sourceCodeUrl)
      .input('hostedAppUrl', sql.VarChar, hostedAppUrl)
      .query(`INSERT INTO submissions (
        user_id, username, challenge_id, acceptance_id, description, 
        technologies, source_code_url, hosted_app_url
      ) OUTPUT INSERTED.id VALUES (
        @userId, @username, @challengeId, @acceptanceId, @description, 
        @technologies, @sourceCodeUrl, @hostedAppUrl
      )`);

    // Fetch and return the created submission
    const result = await mssqlPool.request()
      .input('id', sql.Int, insertResult.recordset[0].id)
      .query('SELECT * FROM submissions WHERE id = @id');

    res.json(result.recordset[0]);
  } catch (error) {
    console.error('Error submitting solution:', error);
    res.status(500).json({ error: 'Failed to submit solution' });
  }
});

// Get all acceptances
router.get('/acceptances', async (req, res) => {
  try {
    if (!mssqlPool) {
      return res.status(500).json({ error: 'MSSQL not configured' });
    }

    const result = await mssqlPool.request()
      .query('SELECT * FROM challenge_acceptances ORDER BY accepted_at DESC');

    res.json(result.recordset);
  } catch (error) {
    console.error('Error fetching acceptances:', error);
    res.status(500).json({ error: 'Failed to fetch acceptances' });
  }
});

// Update acceptance status
router.put('/acceptances/:username/:challengeId', async (req, res) => {
  try {
    if (!mssqlPool) {
      return res.status(500).json({ error: 'MSSQL not configured' });
    }

    const { username, challengeId } = req.params;
    const { status } = req.body;

    await mssqlPool.request()
      .input('status', sql.VarChar, status)
      .input('username', sql.VarChar, username)
      .input('challengeId', sql.VarChar, challengeId)
      .query('UPDATE challenge_acceptances SET status = @status, updated_at = GETDATE() WHERE username = @username AND challenge_id = @challengeId');

    res.json({ success: true, message: 'Status updated successfully' });
  } catch (error) {
    console.error('Error updating acceptance status:', error);
    res.status(500).json({ error: 'Failed to update status' });
  }
});

// Get all submissions
router.get('/submissions', async (req, res) => {
  try {
    if (!mssqlPool) {
      return res.status(500).json({ error: 'MSSQL not configured' });
    }

    const result = await mssqlPool.request()
      .query('SELECT * FROM submissions ORDER BY submitted_at DESC');

    res.json(result.recordset);
  } catch (error) {
    console.error('Error fetching submissions:', error);
    res.status(500).json({ error: 'Failed to fetch submissions' });
  }
});

// Get all reviews
router.get('/reviews', async (req, res) => {
  try {
    if (!mssqlPool) {
      return res.status(500).json({ error: 'MSSQL not configured' });
    }

    const result = await mssqlPool.request()
      .query('SELECT * FROM submission_reviews ORDER BY reviewed_at DESC');

    res.json(result.recordset);
  } catch (error) {
    console.error('Error fetching reviews:', error);
    res.status(500).json({ error: 'Failed to fetch reviews' });
  }
});

// Add review
router.post('/reviews', async (req, res) => {
  try {
    if (!mssqlPool) {
      return res.status(500).json({ error: 'MSSQL not configured' });
    }

    const { submissionId, status, reviewComment, pointsAwarded, reviewedBy } = req.body;

    const insertResult = await mssqlPool.request()
      .input('submissionId', sql.Int, submissionId)
      .input('status', sql.VarChar, status)
      .input('reviewComment', sql.Text, reviewComment)
      .input('pointsAwarded', sql.Int, pointsAwarded)
      .input('reviewedBy', sql.VarChar, reviewedBy)
      .query(`INSERT INTO submission_reviews (
        submission_id, status, review_comment, points_awarded, reviewed_by
      ) OUTPUT INSERTED.id VALUES (
        @submissionId, @status, @reviewComment, @pointsAwarded, @reviewedBy
      )`);

    // Fetch and return the created review
    const result = await mssqlPool.request()
      .input('id', sql.Int, insertResult.recordset[0].id)
      .query('SELECT * FROM submission_reviews WHERE id = @id');

    res.json(result.recordset[0]);
  } catch (error) {
    console.error('Error adding review:', error);
    res.status(500).json({ error: 'Failed to add review' });
  }
});

// Reset all data (development only)
router.delete('/reset-all', async (req, res) => {
  try {
    if (!mssqlPool) {
      return res.status(500).json({ error: 'MSSQL not configured' });
    }

    // Clear in correct order due to foreign key constraints
    await mssqlPool.request().query('DELETE FROM submission_reviews');
    await mssqlPool.request().query('DELETE FROM submissions');
    await mssqlPool.request().query('DELETE FROM challenge_acceptances');
    await mssqlPool.request().query('DELETE FROM user_points_history');

    res.json({ success: true, message: 'All data reset successfully' });
  } catch (error) {
    console.error('Error resetting data:', error);
    res.status(500).json({ error: 'Failed to reset data' });
  }
});

// Export router and initialization function
export { router as mssqlRouter, initializeMSSQL };
export default router;
