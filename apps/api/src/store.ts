import { 
  NewsArticle, 
  ResearchAnalysis, 
  SentimentAnalysis, 
  RiskAnalysis, 
  ConsensusResult, 
  BlockchainTransaction, 
  AgentLog, 
  SystemState,
  Sentiment,
  RiskLevel
} from '@verisent/types';

class MemoryStore {
  private state: SystemState = {
    articles: [],
    research: {},
    sentiment: {},
    risk: {},
    consensus: {},
    transactions: [],
    logs: [],
    isDemoActive: false
  };

  private maxItems = 50;
  private maxLogs = 100;

  constructor() {
    // this.seedInitialData(); // Commented out to boot up with a clean state (real data only)
  }

  getState(): SystemState {
    return this.state;
  }

  isDemoActive(): boolean {
    return this.state.isDemoActive;
  }

  setDemoActive(active: boolean) {
    this.state.isDemoActive = active;
  }

  addArticle(article: NewsArticle) {
    this.state.articles.unshift(article);
    if (this.state.articles.length > this.maxItems) {
      const removed = this.state.articles.pop();
      if (removed) {
        delete this.state.research[removed.id];
        delete this.state.sentiment[removed.id];
        delete this.state.risk[removed.id];
        delete this.state.consensus[removed.id];
      }
    }
  }

  addResearch(research: ResearchAnalysis) {
    this.state.research[research.articleId] = research;
  }

  addSentiment(sentiment: SentimentAnalysis) {
    this.state.sentiment[sentiment.articleId] = sentiment;
  }

  addRisk(risk: RiskAnalysis) {
    this.state.risk[risk.articleId] = risk;
  }

  addConsensus(consensus: ConsensusResult) {
    this.state.consensus[consensus.articleId] = consensus;
  }

  addTransaction(tx: BlockchainTransaction) {
    this.state.transactions.unshift(tx);
    if (this.state.transactions.length > this.maxItems) {
      this.state.transactions.pop();
    }
  }

  updateTransactionStatus(txHash: string, status: 'PENDING' | 'CONFIRMED' | 'FAILED', blockNumber?: number) {
    const tx = this.state.transactions.find(t => t.txHash === txHash);
    if (tx) {
      tx.status = status;
      if (blockNumber) tx.blockNumber = blockNumber;
    }
  }

  addLog(log: AgentLog) {
    this.state.logs.unshift(log);
    if (this.state.logs.length > this.maxLogs) {
      this.state.logs.pop();
    }
  }

  private seedInitialData() {
    const now = new Date();
    
    // Seed initial mock articles and pipeline results
    const seedData = [
      {
        id: 'seed-1',
        headline: 'Somnia Network Achieves Record 100k TPS in Devnet Stress Test',
        source: 'CoinDesk',
        url: 'https://coindesk.com/somnia-100k-tps',
        timestamp: new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString(),
        relevanceScore: 0.95,
        research: {
          summary: 'Somnia, an ultra-scalable EVM blockchain, hit a milestone of 100,000 transactions per second in its latest devnet stress tests with low latency.',
          assets: ['SOMNIA', 'ETH'],
          category: 'adoption' as const,
          importance: 9
        },
        sentiment: {
          sentiment: 'BULLISH' as Sentiment,
          confidence: 0.94,
          reasoning: ['Sub-second latency and 100k TPS unlocks high-frequency trading and mass social apps.', 'EVM compatibility means instant dev migration.']
        },
        risk: {
          riskLevel: 'LOW' as RiskLevel,
          volatilityScore: 0.35,
          warning: 'No major risk. Standard network stress tests don\'t always replicate real-world congestion.'
        },
        consensus: {
          finalSentiment: 'BULLISH' as Sentiment,
          confidence: 0.91,
          marketImpact: 9,
          consensusReasoning: 'Unanimous bullish sentiment. Scaling EVM to 100k TPS is a massive catalyst for decentralized finance and gamefi on Somnia.'
        },
        tx: {
          txHash: '0x9ae65f8a002fcfb0922f3e82d1c9ad90e0c8d1f2e34bfb56d78a9c02ff86cd0c',
          blockNumber: 12050410,
          status: 'CONFIRMED' as const
        }
      },
      {
        id: 'seed-2',
        headline: 'SEC Approves Spot Ethereum ETF Options Trading on Major Exchanges',
        source: 'Cointelegraph',
        url: 'https://cointelegraph.com/sec-approves-eth-options',
        timestamp: new Date(now.getTime() - 18 * 60 * 60 * 1000).toISOString(),
        relevanceScore: 0.92,
        research: {
          summary: 'The SEC officially approved the listing and trading of options for Spot Ethereum Exchange Traded Funds, offering institutions hedging capabilities.',
          assets: ['ETH'],
          category: 'ETF' as const,
          importance: 8
        },
        sentiment: {
          sentiment: 'BULLISH' as Sentiment,
          confidence: 0.88,
          reasoning: ['Options enable complex institutional yield-generating and hedging strategies.', 'Further integrates Ethereum into standard financial markets.']
        },
        risk: {
          riskLevel: 'LOW' as RiskLevel,
          volatilityScore: 0.42,
          warning: 'Short-term volatility expected due to derivatives leverage, but overall risk is structurally low.'
        },
        consensus: {
          finalSentiment: 'BULLISH' as Sentiment,
          confidence: 0.86,
          marketImpact: 8,
          consensusReasoning: 'Bullish consensus. Options approval is a major milestone for institutional capital inflows into the Ethereum ecosystem.'
        },
        tx: {
          txHash: '0xcd347fe90e729a67a030b4202d0cf3b60337e6da48d1e2e13fae0988cc8b9a10',
          blockNumber: 12050982,
          status: 'CONFIRMED' as const
        }
      },
      {
        id: 'seed-3',
        headline: 'Regulatory Uncertainties Restrict Liquidity Across Centralized Exchanges',
        source: 'Decrypt',
        url: 'https://decrypt.co/regulatory-uncertainty-liquidity',
        timestamp: new Date(now.getTime() - 12 * 60 * 60 * 1000).toISOString(),
        relevanceScore: 0.88,
        research: {
          summary: 'Market makers are pulling back order books on centralized crypto platforms due to unclear regulatory guidelines in the EU and US.',
          assets: ['BTC', 'ETH', 'SOL'],
          category: 'regulation' as const,
          importance: 7
        },
        sentiment: {
          sentiment: 'BEARISH' as Sentiment,
          confidence: 0.72,
          reasoning: ['Lower order book depth leads to wider spreads and higher slippage.', 'Market makers reducing risk limits sentiment expansion.']
        },
        risk: {
          riskLevel: 'HIGH' as RiskLevel,
          volatilityScore: 0.78,
          warning: 'High risk of flash crashes or abrupt liquidations due to thin order book depth.'
        },
        consensus: {
          finalSentiment: 'BEARISH' as Sentiment,
          confidence: 0.74,
          marketImpact: 6,
          consensusReasoning: 'Bearish consensus. Regulatory friction slowing market maker engagement, triggering higher short-term risk levels.'
        },
        tx: {
          txHash: '0xf4d38ba986234bcecd9081e7dcdbc938ef128a38a7c29be190cfb63892a01490',
          blockNumber: 12051550,
          status: 'CONFIRMED' as const
        }
      },
      {
        id: 'seed-4',
        headline: 'Massive Whale Wallet Deposits $80 Million in SOL to Binance',
        source: 'RSS Feeds',
        url: 'https://rss.whale-alerts/sol-transfer',
        timestamp: new Date(now.getTime() - 6 * 60 * 60 * 1000).toISOString(),
        relevanceScore: 0.81,
        research: {
          summary: 'A wallet that had been dormant for 2 years transferred 800,000 SOL to a Binance deposit address, creating downward spot price pressure.',
          assets: ['SOL'],
          category: 'whale movement' as const,
          importance: 6
        },
        sentiment: {
          sentiment: 'NEUTRAL' as Sentiment,
          confidence: 0.65,
          reasoning: ['Whale deposit might be for OTC trading or staking rather than instant market sell.', 'Creates psychological resistance for retail buyers.']
        },
        risk: {
          riskLevel: 'MEDIUM' as RiskLevel,
          volatilityScore: 0.58,
          warning: 'Moderate volatility expected in the next few hours depending on order book absorption.'
        },
        consensus: {
          finalSentiment: 'NEUTRAL' as Sentiment,
          confidence: 0.62,
          marketImpact: 5,
          consensusReasoning: 'Neutral consensus. Potential sell pressure is balanced by strong spot support near major levels.'
        },
        tx: {
          txHash: '0x17cba56f8902c3ef48de1d900bc76aa610d9fa87ccbc0de9d817f65f02bcda77',
          blockNumber: 12052100,
          status: 'CONFIRMED' as const
        }
      }
    ];

    // Seed the store with initial values
    for (const data of seedData) {
      const article: NewsArticle = {
        id: data.id,
        headline: data.headline,
        source: data.source,
        url: data.url,
        timestamp: data.timestamp,
        relevanceScore: data.relevanceScore
      };

      this.addArticle(article);
      this.addResearch({ articleId: data.id, ...data.research });
      this.addSentiment({ articleId: data.id, ...data.sentiment });
      this.addRisk({ articleId: data.id, ...data.risk });
      this.addConsensus({ articleId: data.id, ...data.consensus });

      const tx: BlockchainTransaction = {
        id: `tx-${data.id}`,
        articleId: data.id,
        txHash: data.tx.txHash,
        blockNumber: data.tx.blockNumber,
        status: data.tx.status,
        sentiment: data.sentiment.sentiment,
        confidence: data.sentiment.confidence,
        marketImpact: data.consensus.marketImpact,
        timestamp: data.timestamp
      };
      this.addTransaction(tx);

      // Seed logs for this article to look like a full historical execution run
      const timeOffset = new Date(data.timestamp).getTime();
      
      this.addLog({
        id: `log-1-${data.id}`,
        articleId: data.id,
        agentName: 'NewsDiscovery',
        message: `Detected article from ${data.source}: "${data.headline.slice(0, 40)}..."`,
        status: 'COMPLETED',
        timestamp: new Date(timeOffset).toISOString()
      });

      this.addLog({
        id: `log-2-${data.id}`,
        articleId: data.id,
        agentName: 'Research',
        message: `Extracted assets [${data.research.assets.join(', ')}]. Category: ${data.research.category}.`,
        status: 'COMPLETED',
        timestamp: new Date(timeOffset + 1000).toISOString()
      });

      this.addLog({
        id: `log-3-${data.id}`,
        articleId: data.id,
        agentName: 'Sentiment',
        message: `Determined market sentiment: ${data.sentiment.sentiment} (Confidence: ${Math.round(data.sentiment.confidence * 100)}%)`,
        status: 'COMPLETED',
        timestamp: new Date(timeOffset + 2500).toISOString()
      });

      this.addLog({
        id: `log-4-${data.id}`,
        articleId: data.id,
        agentName: 'Risk',
        message: `Volatility score estimated at ${data.risk.volatilityScore}. Risk Level: ${data.risk.riskLevel}`,
        status: 'COMPLETED',
        timestamp: new Date(timeOffset + 4000).toISOString()
      });

      this.addLog({
        id: `log-5-${data.id}`,
        articleId: data.id,
        agentName: 'Consensus',
        message: `Consensus reached: Final Verdict: ${data.consensus.finalSentiment} (Impact: ${data.consensus.marketImpact}/10)`,
        status: 'COMPLETED',
        timestamp: new Date(timeOffset + 5000).toISOString()
      });

      this.addLog({
        id: `log-6-${data.id}`,
        articleId: data.id,
        agentName: 'Oracle',
        message: `Published sentiment to Somnia smart contract (Tx: ${data.tx.txHash.slice(0, 10)}...)`,
        status: 'COMPLETED',
        timestamp: new Date(timeOffset + 6500).toISOString()
      });
    }
  }
}

export const store = new MemoryStore();
