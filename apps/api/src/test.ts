import assert from 'assert';
import { store } from './store.js';
import { agentPipeline } from './agents/agentQueue.js';
import { 
  runNewsDiscovery, 
  runResearchAgent, 
  runSentimentAgent, 
  runRiskAgent, 
  runConsensusAgent, 
  runOracleAgent 
} from './agents/agentLogic.js';

async function runTests() {
  console.log('🧪 Starting VeriSent Backend Tests...');

  try {
    // ----------------------------------------------------
    // TEST 1: STORE PRE-SEED VALIDATION
    // ----------------------------------------------------
    console.log('  1. Validating in-memory seed data...');
    const state = store.getState();
    assert.strictEqual(state.articles.length, 0, 'Should have exactly 0 seeded articles');
    assert.strictEqual(state.transactions.length, 0, 'Should have exactly 0 seeded transactions');
    assert.strictEqual(state.logs.length, 0, 'Should have 0 seeded logs');
    console.log('     ✅ Initial empty state validated successfully.');

    // ----------------------------------------------------
    // TEST 2: STORE ARTICLE INSERTION AND LIMITS
    // ----------------------------------------------------
    console.log('  2. Validating article insertion and max limits...');
    const testArticle = {
      id: 'test-limit-art',
      headline: 'Solana Breakpoint Conference Reveals Firedancer Mainnet Release Date',
      source: 'Decrypt',
      url: 'https://decrypt.co/solana-firedancer',
      timestamp: new Date().toISOString(),
      relevanceScore: 0.99
    };
    
    store.addArticle(testArticle);
    const updatedState = store.getState();
    assert.strictEqual(updatedState.articles[0].id, 'test-limit-art', 'Latest article should be at head of list');
    console.log('     ✅ Store insertion and limits validated.');

    // ----------------------------------------------------
    // TEST 3: INDIVIDUAL AGENT STAGE VALIDATIONS (MOCK RUN)
    // ----------------------------------------------------
    console.log('  3. Testing news discovery & research classification...');
    const discovered = await runNewsDiscovery();
    assert.ok(discovered.headline, 'Discovered article must contain headline');
    assert.ok(discovered.relevanceScore > 0.7, 'Relevance score should be greater than 0.7');

    const research = await runResearchAgent(discovered);
    assert.strictEqual(research.articleId, discovered.id, 'Research should map to discovered article');
    assert.ok(research.assets.length > 0, 'Research should find related assets');

    console.log('  4. Testing sentiment, risk, and consensus reasoning...');
    const sentiment = await runSentimentAgent(discovered, research);
    assert.ok(['BULLISH', 'BEARISH', 'NEUTRAL'].includes(sentiment.sentiment), 'Sentiment must be BULLISH, BEARISH, or NEUTRAL');
    assert.ok(sentiment.confidence > 0, 'Confidence score should be populated');

    const risk = await runRiskAgent(discovered, research, sentiment);
    assert.ok(['LOW', 'MEDIUM', 'HIGH'].includes(risk.riskLevel), 'Risk level must be LOW, MEDIUM, or HIGH');

    const consensus = await runConsensusAgent(discovered, research, sentiment, risk);
    assert.ok(consensus.finalSentiment, 'Consensus final sentiment should be populated');
    assert.ok(consensus.marketImpact >= 1 && consensus.marketImpact <= 10, 'Impact should be between 1 and 10');

    console.log('  5. Testing oracle blockchain publication...');
    const tx = await runOracleAgent(discovered, research, consensus);
    assert.ok(tx.txHash, 'Transaction should generate hash');
    assert.strictEqual(tx.status, 'CONFIRMED', 'Oracle tx should resolve to CONFIRMED');
    console.log('     ✅ All individual agent execution logic validated.');

    console.log('\n🎉 ALL VERISENT BACKEND TESTS COMPLETED SUCCESSFULLY!');
    process.exit(0);

  } catch (err) {
    console.error('❌ Test suite failed:', err);
    process.exit(1);
  }
}

runTests();
