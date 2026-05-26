import fastify from 'fastify';
import cors from '@fastify/cors';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import pino from 'pino';
import { store } from './store.js';
import { agentPipeline } from './agents/agentQueue.js';

dotenv.config();

const logger = pino({
  transport: {
    target: 'pino-pretty',
    options: { colorize: true }
  }
});

// Environment variables schema validation
const validateEnvironment = () => {
  const errors: string[] = [];
  if (process.env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY.startsWith('AIzaSy')) {
    errors.push('GEMINI_API_KEY must be a valid Google AI Studio key starting with "AIzaSy"');
  }
  if (process.env.ORACLE_PRIVATE_KEY && !process.env.ORACLE_PRIVATE_KEY.startsWith('0x')) {
    errors.push('ORACLE_PRIVATE_KEY must be a valid hex string starting with "0x"');
  }
  if (errors.length > 0) {
    logger.error(`Environment validation failed: ${errors.join(', ')}`);
    process.exit(1);
  }
  logger.info('Environment config validation passed.');
};
validateEnvironment();

const app = fastify({ logger });

// Custom in-memory sliding token bucket rate limiter
const rateLimitMap = new Map<string, { tokens: number; lastRefill: number }>();
const LIMIT_CAPACITY = 100; // max requests
const REFILL_INTERVAL = 600; // refill 1 token every 600ms (100 tokens per minute)

app.addHook('onRequest', async (request, reply) => {
  const ip = request.ip;
  const now = Date.now();
  
  let bucket = rateLimitMap.get(ip);
  if (!bucket) {
    bucket = { tokens: LIMIT_CAPACITY, lastRefill: now };
    rateLimitMap.set(ip, bucket);
  } else {
    const elapsed = now - bucket.lastRefill;
    const refillTokens = Math.floor(elapsed / REFILL_INTERVAL);
    if (refillTokens > 0) {
      bucket.tokens = Math.min(LIMIT_CAPACITY, bucket.tokens + refillTokens);
      bucket.lastRefill = now;
    }
  }

  if (bucket.tokens <= 0) {
    reply.status(429).send({ 
      error: 'Too Many Requests', 
      message: 'API rate limit exceeded. IP blocked for 1 minute.' 
    });
    return;
  }

  bucket.tokens--;
});

// Secure HTTP Security Headers (CSP, Frame options, MIME prevention)
app.addHook('onSend', async (request, reply, payload) => {
  reply.header('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'; object-src 'none';");
  reply.header('X-Frame-Options', 'DENY');
  reply.header('X-Content-Type-Options', 'nosniff');
  reply.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  reply.header('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  return payload;
});

// Enable CORS
await app.register(cors, {
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
});

// Health check endpoint
app.get('/health', async () => {
  return { status: 'ok', timestamp: new Date().toISOString() };
});

// Observability metrics endpoint
app.get('/metrics', async () => {
  const state = store.getState();
  return {
    uptime: process.uptime(),
    activeConnections: io ? io.engine.clientsCount : 0,
    totalArticles: state.articles.length,
    totalTransactions: state.transactions.length,
    totalLogs: state.logs.length,
    isDemoActive: state.isDemoActive
  };
});

// Fetch current in-memory dashboard state
app.get('/api/state', async () => {
  return store.getState();
});

// Manually trigger a news analysis pipeline run
app.post('/api/trigger', async (req, reply) => {
  app.log.info('Manual pipeline execution triggered.');
  agentPipeline.triggerPipeline();
  return { status: 'triggered', timestamp: new Date().toISOString() };
});

// Toggle autonomous Demo Loop
app.post('/api/demo/toggle', async (req, reply) => {
  const currentState = store.getState().isDemoActive;
  const targetState = !currentState;
  
  store.setDemoActive(targetState);
  app.log.info(`Demo mode toggled to: ${targetState}`);
  
  if (targetState) {
    startDemoInterval();
  } else {
    stopDemoInterval();
  }

  io.emit('demo_state_changed', { isDemoActive: targetState });
  return { isDemoActive: targetState };
});

// Bind WebSocket server to Fastify port
let io: Server;
let demoInterval: NodeJS.Timeout | null = null;

// Starts the demo loop that automatically triggers pipeline runs
function startDemoInterval() {
  if (demoInterval) clearInterval(demoInterval);
  
  app.log.info("Starting autonomous Demo loop...");
  // Trigger first run immediately
  agentPipeline.triggerPipeline();
  
  // Trigger subsequent runs every 35 seconds to keep the dashboard constantly moving
  demoInterval = setInterval(() => {
    if (store.isDemoActive()) {
      app.log.info("Demo loop triggering next agent pipeline execution...");
      agentPipeline.triggerPipeline();
    }
  }, 35000);
}

function stopDemoInterval() {
  if (demoInterval) {
    app.log.info("Stopping autonomous Demo loop.");
    clearInterval(demoInterval);
    demoInterval = null;
  }
}

// Start Fastify server
const PORT = process.env.PORT ? parseInt(process.env.PORT) : 4000;

const start = async () => {
  try {
    const address = await app.listen({ port: PORT, host: '0.0.0.0' });
    app.log.info(`Server listening on ${address}`);

    // Setup Socket.io
    io = new Server(app.server, {
      cors: {
        origin: '*',
        methods: ['GET', 'POST']
      }
    });

    io.on('connection', (socket) => {
      app.log.info(`Client connected: ${socket.id}`);
      
      // Emit current state on connection
      socket.emit('initial_state', store.getState());

      socket.on('disconnect', () => {
        app.log.info(`Client disconnected: ${socket.id}`);
      });
    });

    // Wire agent pipeline events directly to WebSocket broadcast emissions
    agentPipeline.on('new_article', (article) => {
      io.emit('new_article', article);
    });

    agentPipeline.on('research_completed', (research) => {
      io.emit('research_completed', research);
    });

    agentPipeline.on('sentiment_completed', (sentiment) => {
      io.emit('sentiment_completed', sentiment);
    });

    agentPipeline.on('risk_completed', (risk) => {
      io.emit('risk_completed', risk);
    });

    agentPipeline.on('consensus_updated', (consensus) => {
      io.emit('consensus_updated', consensus);
    });

    agentPipeline.on('sentiment_published', (tx) => {
      io.emit('sentiment_published', tx);
    });

    agentPipeline.on('blockchain_confirmed', (tx) => {
      io.emit('blockchain_confirmed', tx);
    });

    agentPipeline.on('agent_log', (log) => {
      io.emit('agent_log', log);
    });

    // If demo mode is active on startup (e.g. from config), run it
    if (store.isDemoActive()) {
      startDemoInterval();
    }

  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
