const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
const PORT = 5000;

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

let savedToken = null;

/* ---------------- AUTH ---------------- */
app.post('/api/auth', async (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ error: 'Token required' });

  try {
    // Verify token with GitHub
    const user = await axios.get('https://api.github.com/user', {
      headers: { Authorization: `token ${token}` }
    });

    savedToken = token;

    res.json({
      success: true,
      username: user.data.login
    });

  } catch (err) {
    res.status(401).json({ error: 'Invalid GitHub token' });
  }
});

/* ---------------- GET REPOS ---------------- */
app.get('/api/repos', async (req, res) => {
  // allow client to pass the token directly for stateless operation
  let token = null;
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7);
  }
  if (!token) token = savedToken;
  if (!token) return res.status(401).json({ error: 'Not authenticated' });

  try {
    const response = await axios.get('https://api.github.com/user/repos', {
      headers: { Authorization: `token ${token}` }
    });

    const repos = response.data.map(r => ({
      name: r.full_name,
      description: r.description,
      private: r.private,
      created_at: r.created_at,
      updated_at: r.updated_at
    }));

    res.json(repos);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch repositories' });
  }
});

/* ---------------- CHAT ---------------- */
app.post('/api/chat', (req, res) => {
  const { message, repoContext } = req.body;

  // simple logic to answer latest/recent project queries
  const text = (message || '').toLowerCase();
  let debug = `text="${text}" regex=${/latest|recent|newest/.test(text)} repoCount=${repoContext?.length || 0}`;
  let reply;
  if (repoContext && repoContext.length > 0 && /latest|recent|newest/.test(text)) {
    // determine most recently updated repo
    const sorted = [...repoContext].sort((a, b) => {
      const da = new Date(a.updated_at || a.created_at).getTime();
      const db = new Date(b.updated_at || b.created_at).getTime();
      return db - da;
    });
    const top = sorted[0];
    if (top) {
      reply = `Your most recent repository is **${top.name}**`;
      reply += top.updated_at ? ` (updated ${top.updated_at})` : '';
    }
  }
  if (!reply) {
    reply = `You asked: "${message}". I can see ${repoContext?.length || 0} repositories.`;
  }
  // append debug info for inspection
  reply += ` [${debug}]`;
  if (!reply) {
    reply = `You asked: "${message}". I can see ${repoContext?.length || 0} repositories.`;
  }

  res.json({ reply });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});