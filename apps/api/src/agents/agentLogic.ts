import { GoogleGenAI } from '@google/genai';
import { 
  NewsArticle, 
  ResearchAnalysis, 
  SentimentAnalysis, 
  RiskAnalysis, 
  ConsensusResult, 
  BlockchainTransaction,
  Sentiment,
  RiskLevel
} from '@verisent/types';
import { createPublicClient, createWalletClient, http, Hash, Hex } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { store } from '../store.js';

let hasLoggedGeminiStatus = false;

function getGeminiClient() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    if (!hasLoggedGeminiStatus) {
      console.log('⚠️ [Agent API] GEMINI_API_KEY is missing from environment. Using local mock generator.');
      hasLoggedGeminiStatus = true;
    }
    return null;
  }
  if (!hasLoggedGeminiStatus) {
    console.log('🤖 [Agent API] GEMINI_API_KEY detected! Activating live Gemini 2.5 Flash Lite pipeline.');
    hasLoggedGeminiStatus = true;
  }
  return new GoogleGenAI({ apiKey: key });
}

function getSomniaConfig() {
  return {
    rpcUrl: process.env.SOMNIA_RPC_URL || 'https://dream-rpc.somnia.network',
    privateKey: process.env.ORACLE_PRIVATE_KEY as Hex | undefined,
    contractAddress: process.env.ORACLE_CONTRACT_ADDRESS as Hex | undefined
  };
}

// Helper to generate deterministic mock data based on headline content
function getHeadlineAssetAndSentiment(headline: string): { assets: string[], category: string, sentiment: Sentiment, importance: number } {
  const normalized = headline.toLowerCase();
  const assets: string[] = [];
  if (normalized.includes('btc') || normalized.includes('bitcoin')) assets.push('BTC');
  if (normalized.includes('eth') || normalized.includes('ethereum')) assets.push('ETH');
  if (normalized.includes('sol') || normalized.includes('solana')) assets.push('SOL');
  if (normalized.includes('somnia')) assets.push('SOMNIA');
  if (assets.length === 0) assets.push('BTC'); // Fallback

  let category = 'adoption';
  if (normalized.includes('etf')) category = 'ETF';
  else if (normalized.includes('sec') || normalized.includes('regulation') || normalized.includes('court') || normalized.includes('tax') || normalized.includes('law')) category = 'regulation';
  else if (normalized.includes('hack') || normalized.includes('exploit') || normalized.includes('drain') || normalized.includes('attack') || normalized.includes('phish')) category = 'hack';
  else if (normalized.includes('binance') || normalized.includes('coinbase') || normalized.includes('exchange') || normalized.includes('ftx')) category = 'exchange';
  else if (normalized.includes('whale') || normalized.includes('transfer') || normalized.includes('wallet') || normalized.includes('deposit')) category = 'whale movement';
  else if (normalized.includes('fed') || normalized.includes('inflation') || normalized.includes('macro') || normalized.includes('rates')) category = 'macro';

  let sentiment: Sentiment = 'NEUTRAL';
  let importance = 5;

  if (
    normalized.includes('approve') || 
    normalized.includes('launch') || 
    normalized.includes('surpass') || 
    normalized.includes('record') || 
    normalized.includes('rise') || 
    normalized.includes('bull') || 
    normalized.includes('partnership') || 
    normalized.includes('adoption') ||
    normalized.includes('tps') ||
    normalized.includes('success')
  ) {
    sentiment = 'BULLISH';
    importance = 7 + Math.floor(Math.random() * 3); // 7-9
  } else if (
    normalized.includes('exploit') || 
    normalized.includes('hack') || 
    normalized.includes('down') || 
    normalized.includes('bear') || 
    normalized.includes('restrict') || 
    normalized.includes('crackdown') || 
    normalized.includes('selloff') || 
    normalized.includes('fine') || 
    normalized.includes('lawsuit')
  ) {
    sentiment = 'BEARISH';
    importance = 6 + Math.floor(Math.random() * 4); // 6-9
  }

  return { assets, category, sentiment, importance };
}

// ----------------------------------------------------
// AGENT 1 - NEWS DISCOVERY AGENT
// ----------------------------------------------------
export async function runNewsDiscovery(): Promise<NewsArticle> {
  const mockHeadlines = [
    "Somnia Network Announces Layer 1 Bridge Integration Supporting Instant Asset Swaps",
    "Ethereum Gas Fees Hit Record Low as Layer 2 Usage Surpasses 85%",
    "SEC Launches Inquiry Into Multi-Chain Staking Protocols Over Securities Violations",
    "Whale Moves 1,200 BTC Off Coinbase Into Cold Storage Wallet",
    "DeFi Staking Protocol Exploited for $8.4 Million via Reentrancy Vulnerability",
    "US Federal Reserve Holds Interest Rates Steady, Citing Stabilized Inflation Metrics",
    "Major Global Investment Fund Submits Application for Spot Solana ETF",
    "Somnia Mainnet Integration Live with Chainlink Oracles for Verified Feeds",
    "European Union Finalizes MiCA Compliance Timeline for Stablycoins Issuers",
    "Crypto Exchange Binance Secures Regulatory Operating License in India"
  ];

  const headline = mockHeadlines[Math.floor(Math.random() * mockHeadlines.length)];
  const source = ["CoinDesk", "Cointelegraph", "Decrypt", "RSS feeds"][Math.floor(Math.random() * 4)];
  const relevanceScore = parseFloat((0.75 + Math.random() * 0.23).toFixed(2));

  return {
    id: `art-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    headline,
    source,
    url: `https://mock-${source.toLowerCase().replace(' ', '')}.com/article/${Date.now()}`,
    timestamp: new Date().toISOString(),
    relevanceScore
  };
}

// ----------------------------------------------------
// AGENT 2 - RESEARCH AGENT
// ----------------------------------------------------
export async function runResearchAgent(article: NewsArticle): Promise<ResearchAnalysis> {
  const info = getHeadlineAssetAndSentiment(article.headline);
  const ai = getGeminiClient();

  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-lite",
        contents: `Headline: ${article.headline}\nSource: ${article.source}`,
        config: {
          systemInstruction: `You are the Research Agent of VeriSent. Read the news headline and summarize the core event. Classify the event category (ETF, regulation, hack, exchange, whale movement, macro, adoption) and extract related tickers/assets. Assign an importance score (1 to 10). Output ONLY a valid JSON object matching this schema:
          {
            "summary": "one or two sentence summary of the news",
            "assets": ["BTC", "ETH"],
            "category": "regulation",
            "importance": 8
          }`,
          responseMimeType: "application/json"
        }
      });

      const data = JSON.parse(response.text || '{}');
      return {
        articleId: article.id,
        summary: data.summary || `Summary for: ${article.headline}`,
        assets: data.assets || info.assets,
        category: data.category || info.category,
        importance: data.importance || info.importance
      };
    } catch (e) {
      // Fallback on error
    }
  }

  // Fallback / Demo mode
  return {
    articleId: article.id,
    summary: `VeriSent Research Agent analyzed an article from ${article.source} reporting that: "${article.headline}". This impacts the market structure of ${info.assets.join(', ')}.`,
    assets: info.assets,
    category: info.category as any,
    importance: info.importance
  };
}

// ----------------------------------------------------
// AGENT 3 - SENTIMENT AGENT
// ----------------------------------------------------
export async function runSentimentAgent(article: NewsArticle, research: ResearchAnalysis): Promise<SentimentAnalysis> {
  const info = getHeadlineAssetAndSentiment(article.headline);
  const ai = getGeminiClient();

  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-lite",
        contents: `Headline: ${article.headline}\nCategory: ${research.category}\nImportance: ${research.importance}\nAssets: ${research.assets.join(', ')}`,
        config: {
          systemInstruction: `You are the Sentiment Agent of VeriSent. Determine the market sentiment (BULLISH, BEARISH, or NEUTRAL) for this news. Produce a confidence score from 0.0 to 1.0. Explain your reasoning in 2 distinct points. Output ONLY a valid JSON object matching this schema:
          {
            "sentiment": "BULLISH",
            "confidence": 0.85,
            "reasoning": [
              "reasoning point 1",
              "reasoning point 2"
            ]
          }`,
          responseMimeType: "application/json"
        }
      });

      const data = JSON.parse(response.text || '{}');
      return {
        articleId: article.id,
        sentiment: (data.sentiment || info.sentiment) as Sentiment,
        confidence: data.confidence || 0.8,
        reasoning: data.reasoning || ["Sentiment driven by regulatory framework updates.", "Asset liquidity remains supported by macro factors."]
      };
    } catch (e) {
      // Fallback
    }
  }

  // Fallback / Demo mode
  let confidence = parseFloat((0.6 + Math.random() * 0.35).toFixed(2));
  let reasoning: string[] = [];

  if (info.sentiment === 'BULLISH') {
    reasoning = [
      `Positive catalyst identified for ${research.assets.join(', ')} under category ${research.category}.`,
      `Enhanced liquidity and utility expected, pushing buy-side demand.`
    ];
  } else if (info.sentiment === 'BEARISH') {
    reasoning = [
      `Negatives regarding ${research.category} will likely restrict trading desks and retail confidence.`,
      `Asset outflows detected in exchange flows. Short-term hedging is highly recommended.`
    ];
  } else {
    reasoning = [
      `Event represents normal market activity or structural realignment with no immediate direction bias.`,
      `Order books on ${research.assets.join(', ')} are matching transaction flows smoothly.`
    ];
  }

  return {
    articleId: article.id,
    sentiment: info.sentiment,
    confidence,
    reasoning
  };
}

// ----------------------------------------------------
// AGENT 4 - RISK AGENT
// ----------------------------------------------------
export async function runRiskAgent(article: NewsArticle, research: ResearchAnalysis, sentiment: SentimentAnalysis): Promise<RiskAnalysis> {
  const info = getHeadlineAssetAndSentiment(article.headline);
  const ai = getGeminiClient();

  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-lite",
        contents: `Headline: ${article.headline}\nSentiment: ${sentiment.sentiment}\nImportance: ${research.importance}`,
        config: {
          systemInstruction: `You are the Risk Agent of VeriSent. Estimate volatility risk (LOW, MEDIUM, or HIGH) and provide a numerical volatility score from 0.0 to 1.0. Highlight any warnings or conflicting signals. Output ONLY a valid JSON object matching this schema:
          {
            "riskLevel": "MEDIUM",
            "volatilityScore": 0.65,
            "warning": "description of potential danger or risk warning"
          }`,
          responseMimeType: "application/json"
        }
      });

      const data = JSON.parse(response.text || '{}');
      return {
        articleId: article.id,
        riskLevel: (data.riskLevel || (research.importance > 7 ? 'HIGH' : 'MEDIUM')) as RiskLevel,
        volatilityScore: data.volatilityScore || 0.5,
        warning: data.warning || "Standard trading volatility expected during Asian session open."
      };
    } catch (e) {
      // Fallback
    }
  }

  // Fallback / Demo mode
  let riskLevel: RiskLevel = 'LOW';
  let volatilityScore = parseFloat((0.2 + Math.random() * 0.7).toFixed(2));
  let warning = "Normal session trading parameters are active.";

  if (research.importance > 7) {
    riskLevel = 'HIGH';
    warning = `High volatility alert: News category '${research.category}' creates structural supply/demand imbalances.`;
  } else if (research.importance > 5) {
    riskLevel = 'MEDIUM';
    warning = "Moderate volatility expected. Position adjustments detected on centralized order books.";
  }

  return {
    articleId: article.id,
    riskLevel,
    volatilityScore,
    warning
  };
}

// ----------------------------------------------------
// AGENT 5 - CONSENSUS AGENT
// ----------------------------------------------------
export async function runConsensusAgent(
  article: NewsArticle,
  research: ResearchAnalysis,
  sentiment: SentimentAnalysis,
  risk: RiskAnalysis
): Promise<ConsensusResult> {
  const ai = getGeminiClient();
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-lite",
        contents: `Article: ${article.headline}\nResearch Category: ${research.category}\nSentiment: ${sentiment.sentiment} (Confidence: ${sentiment.confidence})\nRisk Level: ${risk.riskLevel} (Volatility: ${risk.volatilityScore})`,
        config: {
          systemInstruction: `You are the Consensus Agent of VeriSent. Read the previous agent outputs and form a final consolidated verdict (BULLISH, BEARISH, NEUTRAL). Compute final confidence score (0.0 to 1.0), market impact rating (1 to 10), and write a unified reasoning explanation. Output ONLY a valid JSON object:
          {
            "finalSentiment": "BULLISH",
            "confidence": 0.89,
            "marketImpact": 8,
            "consensusReasoning": "Unified consensus verdict reasoning."
          }`,
          responseMimeType: "application/json"
        }
      });

      const data = JSON.parse(response.text || '{}');
      return {
        articleId: article.id,
        finalSentiment: (data.finalSentiment || sentiment.sentiment) as Sentiment,
        confidence: data.confidence || sentiment.confidence,
        marketImpact: data.marketImpact || research.importance,
        consensusReasoning: data.consensusReasoning || "Consensus aligned on general asset direction."
      };
    } catch (e) {
      // Fallback
    }
  }

  // Fallback / Demo mode
  const finalSentiment = sentiment.sentiment;
  const confidence = parseFloat(((sentiment.confidence + (1 - risk.volatilityScore * 0.3)) / 2).toFixed(2));
  const marketImpact = research.importance;
  const consensusReasoning = `Consensus verdict resolved as ${finalSentiment} with ${Math.round(confidence * 100)}% agreement. The event represents a ${marketImpact}/10 impact rating, considering structural volatility is estimated at ${risk.riskLevel}.`;

  return {
    articleId: article.id,
    finalSentiment,
    confidence,
    marketImpact,
    consensusReasoning
  };
}

// ----------------------------------------------------
// AGENT 6 - ORACLE AGENT
// ----------------------------------------------------
export async function runOracleAgent(
  article: NewsArticle,
  research: ResearchAnalysis,
  consensus: ConsensusResult
): Promise<BlockchainTransaction> {
  const asset = research.assets[0] || 'BTC';
  const sentimentMap: Record<Sentiment, number> = {
    'BULLISH': 1,
    'NEUTRAL': 0,
    'BEARISH': -1
  };
  const sentimentInt = sentimentMap[consensus.finalSentiment];
  const confidencePct = Math.round(consensus.confidence * 100);
  
  // Create unique hash based on articleId
  const contentHash: Hex = `0x${Buffer.from(article.id).toString('hex').padEnd(64, '0')}`.slice(0, 66) as Hex;
  
  const { rpcUrl, privateKey, contractAddress } = getSomniaConfig();

  // Real Web3 publication if private key is present
  if (privateKey && contractAddress) {
    try {
      const account = privateKeyToAccount(privateKey);
      const publicClient = createPublicClient({
        chain: {
          id: 50312, // Somnia network chain ID (or replace with devnet/testnet)
          name: 'Somnia',
          nativeCurrency: { name: 'Somnia STG', symbol: 'STG', decimals: 18 },
          rpcUrls: { default: { http: [rpcUrl] } }
        },
        transport: http()
      });
      const walletClient = createWalletClient({
        account,
        chain: {
          id: 50312,
          name: 'Somnia',
          nativeCurrency: { name: 'Somnia STG', symbol: 'STG', decimals: 18 },
          rpcUrls: { default: { http: [rpcUrl] } }
        },
        transport: http()
      });

      // Abi fragment matching publishSentiment
      const abi = [
        {
          inputs: [
            { name: 'contentHash', type: 'bytes32' },
            { name: 'asset', type: 'string' },
            { name: 'sentiment', type: 'int8' },
            { name: 'confidence', type: 'uint256' }
          ],
          name: 'publishSentiment',
          outputs: [],
          stateMutability: 'nonpayable',
          type: 'function'
        }
      ] as const;

      // Submit transaction
      const hash = await walletClient.writeContract({
        address: contractAddress,
        abi,
        functionName: 'publishSentiment',
        args: [contentHash, asset, sentimentInt, BigInt(confidencePct)]
      });

      // Wait for confirmation
      const receipt = await publicClient.waitForTransactionReceipt({ hash });

      return {
        id: `tx-${Date.now()}`,
        articleId: article.id,
        txHash: hash,
        blockNumber: Number(receipt.blockNumber),
        status: 'CONFIRMED',
        sentiment: consensus.finalSentiment,
        confidence: consensus.confidence,
        marketImpact: consensus.marketImpact,
        timestamp: new Date().toISOString()
      };
    } catch (e: any) {
      store.addLog({
        id: `log-error-${Date.now()}`,
        articleId: article.id,
        agentName: 'Oracle',
        message: `Failed to submit onchain: ${e.message || e}`,
        status: 'FAILED',
        timestamp: new Date().toISOString()
      });
      // Roll over to mock transaction fallback on Web3 failure
    }
  }

  // Mock / Demo mode blockchain publication
  const simulatedHash = `0x${Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('')}`;
  
  // Delay a bit to simulate actual mining time
  await new Promise(resolve => setTimeout(resolve, 1500));

  // Get current mock block number
  const latestTx = store.getState().transactions[0];
  const nextBlock = latestTx ? latestTx.blockNumber + Math.floor(Math.random() * 50) + 1 : 12052500;

  return {
    id: `tx-${Date.now()}`,
    articleId: article.id,
    txHash: simulatedHash,
    blockNumber: nextBlock,
    status: 'CONFIRMED',
    sentiment: consensus.finalSentiment,
    confidence: consensus.confidence,
    marketImpact: consensus.marketImpact,
    timestamp: new Date().toISOString()
  };
}
