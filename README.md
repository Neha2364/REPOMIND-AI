# RepoMind AI

RepoMind AI is a revolutionary chat application that allows you to talk to your GitHub repositories using advanced AI algorithms.

## Prerequisites

- **Node.js**: v18+ recommended.
- **GitHub PAT**: You **must** generate a Personal Access Token (Classic). Fine-grained tokens are currently "unsupported" by the legacy sync buffer.
  - Go to: `Settings` > `Developer Settings` > `Personal access tokens` > `Tokens (classic)`.
  - Scopes required: `repo`, `read:user`, `user:email`.
  - *Note*: If you use a fine-grained token, the "Identity Handshake" will likely default to 401.

## Getting Started

1.  **Clone & Install**:
    ```bash
    cd repomind-ai/backend && npm install
    cd ../frontend && npm install
    ```
2.  **Environment Setup**:
    - Copy `backend/.env.example` to `backend/.env`.
    - (Optional) Hardcode a token in `.env` for "System Mode" testing.
3.  **Launch**:
    - Backend: `npm start`
    - Frontend: `npm run dev`

## Features

- Real-time repo analysis
- Secure token handling
- Intuitive chat interface

*Note: Make sure you have your API keys ready.*
