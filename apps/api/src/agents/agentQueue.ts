import { EventEmitter } from 'events';
import { store } from '../store.js';
import { 
  runNewsDiscovery, 
  runResearchAgent, 
  runSentimentAgent, 
  runRiskAgent, 
  runConsensusAgent, 
  runOracleAgent 
} from './agentLogic.js';
import { 
  NewsArticle, 
  ResearchAnalysis, 
  SentimentAnalysis, 
  RiskAnalysis, 
  ConsensusResult, 
  BlockchainTransaction,
  AgentLog 
} from '@verisent/types';

class AgentPipeline extends EventEmitter {
  private isProcessing = false;
  private queue: Array<() => Promise<void>> = [];

  constructor() {
    super();
  }

  // Enqueues a new pipeline execution
  async triggerPipeline() {
    this.queue.push(async () => {
      await this.executePipeline();
    });

    if (!this.isProcessing) {
      await this.processQueue();
    }
  }

  private async processQueue() {
    if (this.queue.length === 0) {
      this.isProcessing = false;
      return;
    }

    this.isProcessing = true;
    const task = this.queue.shift();
    if (task) {
      try {
        await task();
      } catch (err) {
        console.error("Error running pipeline task:", err);
      }
    }
    await this.processQueue();
  }

  private async executePipeline() {
    try {
      // ----------------------------------------------------
      // STAGE 1: NEWS DISCOVERY
      // ----------------------------------------------------
      this.emitLog('NewsDiscovery', 'STARTED', 'Scanning news aggregators and RSS feeds...');
      await new Promise(r => setTimeout(r, 1200));

      const article = await runNewsDiscovery();
      store.addArticle(article);
      this.emit('new_article', article);
      
      this.emitLog(
        'NewsDiscovery', 
        'COMPLETED', 
        `Headline discovered: "${article.headline}" (${article.source})`,
        article.id,
        article
      );

      // Delay between agents for visualization
      await new Promise(r => setTimeout(r, 1500));

      // ----------------------------------------------------
      // STAGE 2: RESEARCH AGENT
      // ----------------------------------------------------
      this.emitLog('Research', 'STARTED', 'Analyzing headline structure and classifying asset category...', article.id);
      await new Promise(r => setTimeout(r, 1500));

      const research = await runResearchAgent(article);
      store.addResearch(research);
      this.emit('research_completed', research);
      
      this.emitLog(
        'Research', 
        'COMPLETED', 
        `Extracted assets: [${research.assets.join(', ')}]. Category: ${research.category}. Relevance weight: ${article.relevanceScore}`,
        article.id,
        research
      );

      await new Promise(r => setTimeout(r, 1500));

      // ----------------------------------------------------
      // STAGE 3: SENTIMENT AGENT
      // ----------------------------------------------------
      this.emitLog('Sentiment', 'STARTED', `Evaluating market sentiment for ${research.assets.join(', ')}...`, article.id);
      await new Promise(r => setTimeout(r, 1800));

      const sentiment = await runSentimentAgent(article, research);
      store.addSentiment(sentiment);
      this.emit('sentiment_completed', sentiment);

      this.emitLog(
        'Sentiment', 
        'COMPLETED', 
        `Sentiment determined: ${sentiment.sentiment} (Confidence: ${Math.round(sentiment.confidence * 100)}%)`,
        article.id,
        sentiment
      );

      await new Promise(r => setTimeout(r, 1500));

      // ----------------------------------------------------
      // STAGE 4: RISK AGENT
      // ----------------------------------------------------
      this.emitLog('Risk', 'STARTED', 'Estimating volatility parameters and order book warnings...', article.id);
      await new Promise(r => setTimeout(r, 1500));

      const risk = await runRiskAgent(article, research, sentiment);
      store.addRisk(risk);
      this.emit('risk_completed', risk);

      this.emitLog(
        'Risk', 
        'COMPLETED', 
        `Volatility Score: ${risk.volatilityScore}. Calculated Risk Level: ${risk.riskLevel}.`,
        article.id,
        risk
      );

      await new Promise(r => setTimeout(r, 1500));

      // ----------------------------------------------------
      // STAGE 5: CONSENSUS AGENT
      // ----------------------------------------------------
      this.emitLog('Consensus', 'STARTED', 'Aggregating agent outputs and resolving sentiment consensus...', article.id);
      await new Promise(r => setTimeout(r, 1800));

      const consensus = await runConsensusAgent(article, research, sentiment, risk);
      store.addConsensus(consensus);
      this.emit('consensus_updated', consensus);

      this.emitLog(
        'Consensus', 
        'COMPLETED', 
        `Final Verdict: ${consensus.finalSentiment}. Market Impact: ${consensus.marketImpact}/10. Consensus confidence: ${Math.round(consensus.confidence * 100)}%`,
        article.id,
        consensus
      );

      await new Promise(r => setTimeout(r, 1500));

      // ----------------------------------------------------
      // STAGE 6: ORACLE AGENT (Publishing)
      // ----------------------------------------------------
      this.emitLog('Oracle', 'STARTED', 'Encoding payload and requesting signatures for Somnia publication...', article.id);
      
      const tx = await runOracleAgent(article, research, consensus);
      
      // Store transaction as PENDING first
      const pendingTx: BlockchainTransaction = { ...tx, status: 'PENDING' };
      store.addTransaction(pendingTx);
      this.emit('sentiment_published', pendingTx);

      this.emitLog(
        'Oracle', 
        'STARTED', 
        `Transaction sent. Hash: ${tx.txHash.slice(0, 18)}... waiting for confirmation.`,
        article.id
      );

      await new Promise(r => setTimeout(r, 1800));

      // Confirm transaction
      store.updateTransactionStatus(tx.txHash, 'CONFIRMED', tx.blockNumber);
      const confirmedTx = { ...pendingTx, status: 'CONFIRMED' as const, blockNumber: tx.blockNumber };
      this.emit('blockchain_confirmed', confirmedTx);

      this.emitLog(
        'Oracle', 
        'COMPLETED', 
        `Oracle transaction confirmed on Somnia in block #${tx.blockNumber}! Verdict is verified onchain.`,
        article.id,
        confirmedTx
      );

    } catch (err: any) {
      console.error("Pipeline failure:", err);
      this.emitLog('NewsDiscovery', 'FAILED', `Pipeline aborted due to error: ${err.message || err}`);
    }
  }

  private emitLog(
    agentName: AgentLog['agentName'], 
    status: AgentLog['status'], 
    message: string, 
    articleId?: string,
    data?: any
  ) {
    const log: AgentLog = {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      articleId,
      agentName,
      status,
      message,
      data,
      timestamp: new Date().toISOString()
    };
    
    store.addLog(log);
    this.emit('agent_log', log);
  }
}

export const agentPipeline = new AgentPipeline();
