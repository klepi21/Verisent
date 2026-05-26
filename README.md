# VeriSent

### Autonomous Multi-Agent Onchain Market Intelligence Network
*Built for the Somnia Agentothon Hackathon*

VeriSent is a production-grade, autonomous AI multi-agent network that aggregates, processes, filters, and validates crypto market intelligence, publishing verified sentiment and volatility verdicts directly onchain to the Somnia EVM network.

The system is designed to look, feel, and operate like a **futuristic AI Bloomberg Terminal**. It demonstrates **true agent autonomy** (not a chatbot) by orchestrating a sequential execution pipeline of specialized, communicative agents that arrive at a consensus and write verified results to smart contracts in real-time.

---

## 🚀 Key Features

*   **True Agent-First Autonomy:** The system runs continuously without human intervention, scanning headlines, executing analyses, and submitting transactions.
*   **Sequential Multi-Agent Pipeline:**
    1.  **News Discovery Agent:** Discovers and deduplicates crypto news from CoinDesk, Cointelegraph, and Decrypt RSS aggregators.
    2.  **Research Agent:** Performs category classification (ETF, regulation, hack, whale, adoption) and extracts assets.
    3.  **Sentiment Agent:** Calculates market sentiment vectors (Bullish, Bearish, Neutral) and compiles reasoning.
    4.  **Risk Agent:** Computes volatility scores, estimates risks, and flags order book conflicts.
    5.  **Consensus Agent:** Resolves conflicting agent inputs, weights confidence ratings, and generates unified verdicts.
    6.  **Oracle Agent:** Signs the transaction and publishes the metadata hash and sentiment parameters onchain.
*   **Real-time Cyberpunk Terminal UI:** Designed with a dark premium glassmorphism theme using Tailwind, Next.js 16, Framer Motion, and socket.io.
*   **Interactive Agent Coordination Graph:** A live custom SVG network graph that glows and flows as jobs traverse the agent pipeline.
*   **Onchain Verification Ledger:** Real-time block confirmation status monitoring with Somnia explorer transaction hashes.
*   **Zero-Dependency Setup (No Database Provisioning):** All state, agent logs, and transactions are managed in-memory on the Fastify server, requiring zero local database installation (PostgreSQL/Redis) or migrations. It boots up instantly with a single command.
*   **Autonomous Demo Mode:** A high-frequency demo simulator that loops agent runs automatically every ~30s, pre-seeded with rich historical records so the dashboard is active from second one.

---

## 🛠️ System Architecture

```text
       News Sources (CoinDesk, Cointelegraph, Decrypt, RSS)
                               ↓
                   [ News Discovery Agent ]
                               ↓
                       [ Research Agent ]
                               ↓
                      [ Sentiment Agent ]
                               ↓
                         [ Risk Agent ]
                               ↓
                      [ Consensus Agent ]
                               ↓
                        [ Oracle Agent ]
                               ↓
                 [ SentimentOracle Contract ] (Somnia EVM)
                               ↓
                [ Real-time Next.js Dashboard ] (WebSockets)
```

---

## 📂 Project Structure

This monorepo uses npm workspaces:
*   `apps/web`: Next.js 16 dashboard frontend with Zustand, framer-motion, and Socket.io.
*   `apps/api`: Fastify API server with in-memory store, custom pipeline queues, and OpenAI/Viem integrations.
*   `packages/types`: Shared TypeScript interfaces.
*   `contracts`: Solidity implementation of `SentimentOracle.sol` and Foundry tests.

---

## ⚡ Quick Start

### 1. Prerequisites
Ensure you have [Node.js v20+](https://nodejs.org) installed.

### 2. Install Dependencies
Clone the repository, open the directory, and install all workspace packages:
```bash
npm install
```

### 3. Build Workspaces
Compile the TypeScript types, API backend, and Next.js frontend at the root:
```bash
npm run build
```

### 4. Run Development Servers
Start both the Fastify server (port `4000`) and Next.js dashboard (port `3000`) concurrently:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to view the terminal.

---

## 🧪 Testing

### Backend Unit & Integration Tests
Run the mock-pipeline assertions verifying state management, article queues, and agent reasoning scripts:
```bash
npm test --workspace=@verisent/api
```

### Smart Contract Unit Tests
If you have `forge` installed:
```bash
cd contracts
forge test
```

---

## ⚙️ Configuration (.env)

VeriSent works **100% out of the box** without credentials using local mock generators. To enable production API calls and live blockchain publishing, create an `.env` file in `apps/api/`:

```env
PORT=4000
OPENAI_API_KEY=sk-your-openai-api-key
SOMNIA_RPC_URL=https://mock-somnia-rpc.network
ORACLE_PRIVATE_KEY=0x-your-wallet-private-key
ORACLE_CONTRACT_ADDRESS=0x-deployed-sentiment-oracle-address
```

---

## 🛡️ Security & Observability

*   **Rate Limiting:** Built-in IP rate limiter restricting clients to 100 requests per minute.
*   **CSP Headers:** Customized Content-Security-Policy, X-Frame-Options (DENY), and X-Content-Type-Options (nosniff) headers registered in the Fastify engine.
*   **Health & Metrics:** Observability endpoints located at `/health` and `/metrics` returning server uptime, active WebSockets count, and payload metrics.
