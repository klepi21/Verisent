export type Sentiment = 'BULLISH' | 'BEARISH' | 'NEUTRAL';
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';
export type TxStatus = 'PENDING' | 'CONFIRMED' | 'FAILED';

export interface NewsArticle {
  id: string;
  headline: string;
  source: string;
  url: string;
  timestamp: string; // ISO string
  relevanceScore: number;
}

export interface ResearchAnalysis {
  articleId: string;
  summary: string;
  assets: string[];
  category: 'ETF' | 'regulation' | 'hack' | 'exchange' | 'whale movement' | 'macro' | 'adoption';
  importance: number; // 1-10
}

export interface SentimentAnalysis {
  articleId: string;
  sentiment: Sentiment;
  confidence: number; // 0.0 - 1.0
  reasoning: string[];
}

export interface RiskAnalysis {
  articleId: string;
  riskLevel: RiskLevel;
  volatilityScore: number; // 0.0 - 1.0
  warning: string;
}

export interface ConsensusResult {
  articleId: string;
  finalSentiment: Sentiment;
  confidence: number; // 0.0 - 1.0
  marketImpact: number; // 1-10
  consensusReasoning: string;
}

export interface BlockchainTransaction {
  id: string;
  articleId: string;
  txHash: string;
  blockNumber: number;
  status: TxStatus;
  sentiment: Sentiment;
  confidence: number;
  marketImpact: number;
  timestamp: string; // ISO string
}

export interface AgentLog {
  id: string;
  articleId?: string;
  agentName: 'NewsDiscovery' | 'Research' | 'Sentiment' | 'Risk' | 'Consensus' | 'Oracle';
  message: string;
  status: 'STARTED' | 'COMPLETED' | 'FAILED';
  data?: any;
  timestamp: string; // ISO string
}

export interface SystemState {
  articles: NewsArticle[];
  research: Record<string, ResearchAnalysis>;
  sentiment: Record<string, SentimentAnalysis>;
  risk: Record<string, RiskAnalysis>;
  consensus: Record<string, ConsensusResult>;
  transactions: BlockchainTransaction[];
  logs: AgentLog[];
  isDemoActive: boolean;
}
