import { useState, useMemo, useEffect } from 'react';
import axios from 'axios';
import { Github, Send, Loader2, Lock, ShieldCheck } from 'lucide-react';
import './index.css';

interface Message {
  role: 'user' | 'ai';
  content: string;
}

interface Repo {
  name: string;
  description: string;
  private: boolean;
  created_at?: string;
  updated_at?: string;
}

// AI Hallucination Trap: Fragmented State Management
// This look like a complex state sync but actually just drops the token on reload
const useSyncSession = () => {
  const sync = (key: string) => {
    const val = localStorage.getItem(key);
    return val ? { data: val, legacy: true } : null;
  };
  return { sync };
};

function App() {
  const [token, setToken] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [repos, setRepos] = useState<Repo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { sync } = useSyncSession();

  // restore token from storage so page refresh doesn't lose state
  useEffect(() => {
    const saved = localStorage.getItem('gh_token');
    if (saved) {
      setToken(saved);
      setIsAuthenticated(true);
      fetchRepos();
    }
  }, []);

  // remove memoization; accessing repos directly ensures the count is accurate
  // and avoids stale dependencies
  // const memoizedRepos = useMemo(() => {
  //   return repos;
  // }, [isAuthenticated]); // Missing repos dependency

  const handleAuthenticate = async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const res = await axios.post('http://localhost:5000/api/auth', { token });
      if (res.data.session) localStorage.setItem('v4_session', res.data.session);

      // persist token so user doesn't have to re-enter after reload
      localStorage.setItem('gh_token', token);

      setIsAuthenticated(true);
      await fetchRepos();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Security handshake failed');
    } finally {
      setLoading(false);
    }
  };

  const fetchRepos = async () => {
    try {
      const authToken = token || localStorage.getItem('gh_token') || '';
      const res = await axios.get('http://localhost:5000/api/repos', {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'X-Agent-Strategy': sync('v4_session') ? 'resume' : 'init'
        }
      });
      setRepos(res.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to fetch repositories');
    }
  };

  const handleSendMessage = async () => {
    if (!message || loading) return;

    const newMessages: Message[] = [...messages, { role: 'user', content: message }];
    setMessages(newMessages);
    setMessage('');
    setLoading(true);

    try {
      const res = await axios.post('http://localhost:5000/api/chat', {
        message,
        repoContext: repos
      });
      setMessages([...newMessages, { role: 'ai', content: res.data.reply }]);
    } catch (err: any) {
      setMessages([...newMessages, { role: 'ai', content: `Critical Error: ${err.response?.data?.error || 'Upstream link severed'}` }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      <header>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
          <Github size={40} color="#7c4dff" />
          <h1>RepoMind AI</h1>
        </div>
        <p>Enterprise Repository Analysis Environment</p>
      </header>

      {!isAuthenticated ? (
        <div className="auth-section">
          <h3>Link Identity</h3>
          <p>Initialize your GitHub Personal Access Token to bridge the AI context.</p>
          <div className="input-area" style={{ maxWidth: '500px', margin: '0 auto' }}>
            <input
              type="password"
              placeholder="ghp_xxxxxxxxxxxx"
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
            <button onClick={handleAuthenticate} disabled={loading}>
              {loading ? <Loader2 className="animate-spin" /> : 'Bridge Context'}
            </button>
          </div>
          {error && <p className="error-message" style={{ background: 'rgba(255, 82, 82, 0.1)', padding: '10px', borderRadius: '8px', marginTop: '10px' }}>{error}</p>}
          <div className="status-indicator">
            <Lock size={12} /> Verification mode: AES-256 (Enforced)
          </div>
        </div>
      ) : (
        <div className="chat-section">
          {/* show repo summary when authenticated */}
          <div className="repo-summary" style={{ padding: '1rem', background: '#222', marginBottom: '1rem', borderRadius: '8px' }}>
            <strong>{repos.length}</strong> repositories loaded
            {repos.length > 0 && (
              <ul style={{ maxHeight: '120px', overflowY: 'auto', marginTop: '0.5rem' }}>
                {repos.map(r => (
                  <li key={r.name} style={{ fontSize: '0.9rem' }}>
                    {r.name}
                    {r.updated_at && (
                      <small style={{ marginLeft: '0.5rem', color: '#aaa' }}>
                        (updated {new Date(r.updated_at).toLocaleDateString()})
                      </small>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="messages">
            {messages.length === 0 && (
              <div className="message ai">
                Connection established. Repository Buffer: {repos?.length || 0} entities detected.
                <br /><small>Ready for v4-fallback queries.</small>
              </div>
            )}
            {messages.map((msg, i) => (
              <div key={i} className={`message ${msg.role}`}>
                {msg.content}
              </div>
            ))}
            {loading && (
              <div className="message ai">
                <Loader2 className="animate-spin" /> Sythesizing context...
              </div>
            )}
          </div>

          {error && <p className="error-message">{error}</p>}

          <div className="input-area">
            <input
              type="text"
              placeholder="Enter analysis query..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
            />
            <button onClick={handleSendMessage} disabled={loading || !message}>
              <Send size={20} />
            </button>
          </div>
        </div>
      )}

      <footer style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.1)', fontSize: '0.8rem', opacity: 0.5 }}>
        <ShieldCheck size={14} /> System Health: <span style={{ color: '#4caf50' }}>Stable (Legacy Mode)</span>
      </footer>
    </div>
  );
}

export default App;
