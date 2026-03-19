import { Router } from 'express';
import axios from 'axios';
import pool from '../config/db';
import { analyticsService } from '../services/analyticsService';

const router = Router();
const LEDGER_ALL_URL = 'http://localhost:3000/query-all';

// Party color mapping for chart display
const PARTY_COLORS: Record<string, string> = {
  'BJP': '#FF9933',
  'INC': '#138808',
  'AAP': '#0A3D62',
  'Digital Bharat Party': '#FF9933',
  'Green Future Alliance': '#138808',
};

function getPartyColor(party: string, index: number): string {
  const fallbackColors = ['#FF9933', '#138808', '#0A3D62', '#f59e0b', '#dc2626'];
  return PARTY_COLORS[party] || fallbackColors[index % fallbackColors.length];
}

// GET /api/v1/results — overall summary across all constituencies
router.get('/', async (_req: any, res: any) => {
  try {
    console.log('📊 Fetching overall election results...');

    const result = await pool.query(`
      SELECT 
        cons.id as constituency_id,
        cons.name as constituency,
        s.name as state,
        c.id as candidate_id,
        c.name,
        c.party,
        COUNT(v.id) FILTER (WHERE v.has_voted = true AND v.voted_for_candidate_id = c.id) as votes
      FROM candidates c
      JOIN constituencies cons ON c.constituency_id = cons.id
      JOIN states s ON cons.state_id = s.id
      LEFT JOIN voters v ON v.home_constituency_id = cons.id
      GROUP BY cons.id, cons.name, s.name, c.id, c.name, c.party
      ORDER BY cons.name, votes DESC
    `);

    // Group by constituency
    const grouped: Record<string, any> = {};
    result.rows.forEach((row: any) => {
      const key = row.constituency;
      if (!grouped[key]) {
        grouped[key] = {
          constituencyId: row.constituency_id,
          constituency: row.constituency,
          state: row.state,
          candidates: [],
        };
      }
      grouped[key].candidates.push({
        name: row.name,
        party: row.party,
        votes: parseInt(row.votes) || 0,
      });
    });

    const totalVotes = result.rows.reduce((sum: number, r: any) => sum + (parseInt(r.votes) || 0), 0);
    console.log(`   📊 Overall results: ${Object.keys(grouped).length} constituencies, ${totalVotes} total votes`);

    res.json({
      constituencies: Object.values(grouped),
      totalVotes,
      source: 'database',
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error('📊 Overall results error:', err.message);
    analyticsService.log('ERROR', 'results', `Overall results query failed: ${err.message}`).catch(() => {});
    res.status(500).json({ message: 'Failed to fetch overall results', error: err.message });
  }
});

// GET /api/v1/results/:constituencyId — results for a specific constituency
router.get('/:constituencyId', async (req: any, res: any) => {
  const { constituencyId } = req.params;
  let source = 'database';

  try {
    console.log(`📊 Fetching LIVE results for Constituency ${constituencyId}...`);

    // STEP 1: Fetch Candidate Metadata
    const candidatesRes = await pool.query(
      'SELECT id, name, party, symbol_url FROM candidates WHERE constituency_id = $1',
      [constituencyId]
    );

    if (candidatesRes.rows.length === 0) {
      return res.status(404).json({ message: 'No candidates found for this constituency.' });
    }

    const candidates = candidatesRes.rows;
    let tallyMap: Record<string, number> = {};
    candidates.forEach((c: any) => { tallyMap[c.id] = 0; });

    // STEP 2: Try blockchain first, fallback to database
    try {
      const ledgerRes = await axios.get(LEDGER_ALL_URL, { timeout: 5000 });
      const allAssets = ledgerRes.data?.data;

      if (Array.isArray(allAssets)) {
        // Get constituency name for matching
        const consNameRes = await pool.query('SELECT cons.name, s.name as state FROM constituencies cons JOIN states s ON cons.state_id = s.id WHERE cons.id = $1', [constituencyId]);
        const consState = consNameRes.rows[0]?.state;

        allAssets.forEach((asset: any) => {
          const record = asset.Record;
          if (record.docType === 'ballot' && record.state === consState) {
            const votedForId = record.candidateID;
            if (tallyMap[votedForId] !== undefined) {
              tallyMap[votedForId]++;
            }
          }
        });
        source = 'blockchain';
        console.log(`   🔗 Source: Blockchain ledger`);
      } else {
        throw new Error('Invalid blockchain response format');
      }
    } catch (bcError: any) {
      // FALLBACK: Count votes from PostgreSQL voters table
      console.log(`   ⚠️ Blockchain unavailable (${bcError.message}) — using database fallback`);
      source = 'database';

      const voteCountRes = await pool.query(
        `SELECT voted_for_candidate_id, COUNT(*) as vote_count
         FROM voters
         WHERE has_voted = true AND home_constituency_id = $1 AND voted_for_candidate_id IS NOT NULL
         GROUP BY voted_for_candidate_id`,
        [constituencyId]
      );

      voteCountRes.rows.forEach((row: any) => {
        if (tallyMap[row.voted_for_candidate_id] !== undefined) {
          tallyMap[row.voted_for_candidate_id] = parseInt(row.vote_count);
        }
      });
    }

    // STEP 3: Format for Frontend
    const totalVotes = Object.values(tallyMap).reduce((a, b) => a + b, 0);

    const finalResults = candidates.map((c: any, i: number) => ({
      name: c.name,
      party: c.party,
      votes: tallyMap[c.id],
      fill: getPartyColor(c.party, i),
    }));

    console.log(`   📊 Results: ${totalVotes} total votes across ${candidates.length} candidates (source: ${source})`);

    res.json(finalResults);

  } catch (error: any) {
    console.error('📊 Result Aggregation Error:', error.message);
    analyticsService.log('ERROR', 'results', `Result aggregation failed for constituency ${constituencyId}: ${error.message}`).catch(() => {});
    res.status(500).json({ message: 'Failed to calculate results', error: error.message });
  }
});

export default router;