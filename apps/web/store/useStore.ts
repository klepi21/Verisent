import { create } from 'zustand';
import { io, Socket } from 'socket.io-client';
import { 
  SystemState, 
  NewsArticle, 
  ResearchAnalysis, 
  SentimentAnalysis, 
  RiskAnalysis, 
  ConsensusResult, 
  BlockchainTransaction, 
  AgentLog 
} from '@verisent/types';

interface StoreState extends SystemState {
  socket: Socket | null;
  socketConnected: boolean;
  activeAgent: 'NewsDiscovery' | 'Research' | 'Sentiment' | 'Risk' | 'Consensus' | 'Oracle' | null;
  
  // Actions
  initialize: () => Promise<void>;
  connectSocket: () => void;
  disconnectSocket: () => void;
  triggerPipeline: () => Promise<void>;
  toggleDemoMode: () => Promise<void>;
}

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';

export const useStore = create<StoreState>((set, get) => ({
  articles: [],
  research: {},
  sentiment: {},
  risk: {},
  consensus: {},
  transactions: [],
  logs: [],
  isDemoActive: false,
  socket: null,
  socketConnected: false,
  activeAgent: null,

  initialize: async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/state`);
      if (response.ok) {
        const state = await response.json();
        set({
          articles: state.articles,
          research: state.research,
          sentiment: state.sentiment,
          risk: state.risk,
          consensus: state.consensus,
          transactions: state.transactions,
          logs: state.logs,
          isDemoActive: state.isDemoActive
        });
      }
    } catch (error) {
      console.error('Failed to load initial state:', error);
    }
  },

  connectSocket: () => {
    let socket = get().socket;
    if (socket) return;

    socket = io(BACKEND_URL);

    socket.on('connect', () => {
      set({ socketConnected: true });
    });

    socket.on('disconnect', () => {
      set({ socketConnected: false });
    });

    socket.on('initial_state', (state: SystemState) => {
      set({
        articles: state.articles,
        research: state.research,
        sentiment: state.sentiment,
        risk: state.risk,
        consensus: state.consensus,
        transactions: state.transactions,
        logs: state.logs,
        isDemoActive: state.isDemoActive
      });
    });

    socket.on('demo_state_changed', ({ isDemoActive }: { isDemoActive: boolean }) => {
      set({ isDemoActive });
    });

    socket.on('new_article', (article: NewsArticle) => {
      set((state) => ({
        articles: [article, ...state.articles].slice(0, 50),
        activeAgent: 'NewsDiscovery'
      }));
    });

    socket.on('research_completed', (research: ResearchAnalysis) => {
      set((state) => ({
        research: { ...state.research, [research.articleId]: research },
        activeAgent: 'Research'
      }));
    });

    socket.on('sentiment_completed', (sentiment: SentimentAnalysis) => {
      set((state) => ({
        sentiment: { ...state.sentiment, [sentiment.articleId]: sentiment },
        activeAgent: 'Sentiment'
      }));
    });

    socket.on('risk_completed', (risk: RiskAnalysis) => {
      set((state) => ({
        risk: { ...state.risk, [risk.articleId]: risk },
        activeAgent: 'Risk'
      }));
    });

    socket.on('consensus_updated', (consensus: ConsensusResult) => {
      set((state) => ({
        consensus: { ...state.consensus, [consensus.articleId]: consensus },
        activeAgent: 'Consensus'
      }));
    });

    socket.on('sentiment_published', (tx: BlockchainTransaction) => {
      set((state) => ({
        transactions: [tx, ...state.transactions].slice(0, 50),
        activeAgent: 'Oracle'
      }));
    });

    socket.on('blockchain_confirmed', (tx: BlockchainTransaction) => {
      set((state) => {
        const index = state.transactions.findIndex((t) => t.txHash === tx.txHash);
        const updatedTxs = [...state.transactions];
        if (index !== -1) {
          updatedTxs[index] = tx;
        }
        return { 
          transactions: updatedTxs,
          activeAgent: null // Pipeline finished for this agent run
        };
      });
    });

    socket.on('agent_log', (log: AgentLog) => {
      set((state) => {
        // Highlight active agent based on log events
        let activeAgent = state.activeAgent;
        if (log.status === 'STARTED') {
          activeAgent = log.agentName;
        }

        return {
          logs: [log, ...state.logs].slice(0, 100),
          activeAgent
        };
      });
    });

    set({ socket });
  },

  disconnectSocket: () => {
    const socket = get().socket;
    if (socket) {
      socket.disconnect();
      set({ socket: null, socketConnected: false });
    }
  },

  triggerPipeline: async () => {
    try {
      await fetch(`${BACKEND_URL}/api/trigger`, { method: 'POST' });
    } catch (error) {
      console.error('Failed to trigger agent pipeline:', error);
    }
  },

  toggleDemoMode: async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/demo/toggle`, { method: 'POST' });
      if (response.ok) {
        const data = await response.json();
        set({ isDemoActive: data.isDemoActive });
      }
    } catch (error) {
      console.error('Failed to toggle demo mode:', error);
    }
  }
}));
