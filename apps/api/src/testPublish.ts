import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createPublicClient, createWalletClient, http, Hex } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '../.env');
dotenv.config({ path: envPath });

const SOMNIA_RPC_URL = process.env.SOMNIA_RPC_URL || 'https://dream-rpc.somnia.network';
const ORACLE_PRIVATE_KEY = process.env.ORACLE_PRIVATE_KEY as Hex | undefined;
const ORACLE_CONTRACT_ADDRESS = process.env.ORACLE_CONTRACT_ADDRESS as Hex | undefined;

async function testPublish() {
  console.log('🧪 Testing publishSentiment transaction directly...');
  
  if (!ORACLE_PRIVATE_KEY || !ORACLE_CONTRACT_ADDRESS) {
    console.error('❌ Missing environment variables in apps/api/.env');
    return;
  }

  const account = privateKeyToAccount(ORACLE_PRIVATE_KEY);
  console.log(`🔑 Wallet: ${account.address}`);
  console.log(`📍 Contract: ${ORACLE_CONTRACT_ADDRESS}`);

  const publicClient = createPublicClient({
    chain: {
      id: 50312,
      name: 'Somnia Shannon Testnet',
      nativeCurrency: { name: 'Somnia Test Token', symbol: 'STT', decimals: 18 },
      rpcUrls: { default: { http: [SOMNIA_RPC_URL] } }
    },
    transport: http()
  });

  const walletClient = createWalletClient({
    account,
    chain: {
      id: 50312,
      name: 'Somnia Shannon Testnet',
      nativeCurrency: { name: 'Somnia Test Token', symbol: 'STT', decimals: 18 },
      rpcUrls: { default: { http: [SOMNIA_RPC_URL] } }
    },
    transport: http()
  });

  const balance = await publicClient.getBalance({ address: account.address });
  console.log(`💰 Balance: ${balance.toString()} wei (${balance ? 'funded' : '0'}); RPC URL: ${SOMNIA_RPC_URL}`);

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

  const contentHash: Hex = `0x${Buffer.from('debug-' + Date.now()).toString('hex').padEnd(64, '0')}`.slice(0, 66) as Hex;
  console.log(`🧬 Generated Hash: ${contentHash}`);

  try {
    const hash = await walletClient.writeContract({
      address: ORACLE_CONTRACT_ADDRESS,
      abi,
      functionName: 'publishSentiment',
      args: [contentHash, 'SOL', 0, 80n]
    });

    console.log(`📨 Tx sent! Hash: ${hash}`);
    console.log('⏳ Waiting for confirmation...');
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    console.log(`✅ Tx confirmed in block ${receipt.blockNumber}! Status: ${receipt.status}`);
  } catch (err: any) {
    console.error('❌ Transaction failed with error stack:');
    console.error(err);
  }
}

testPublish().catch(console.error);
