import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import solc from 'solc';
import dotenv from 'dotenv';
import { 
  createPublicClient, 
  createWalletClient, 
  http, 
  Hex, 
  parseEther,
  formatEther
} from 'viem';
import { privateKeyToAccount, generatePrivateKey } from 'viem/accounts';

// Load environment config
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '../.env');

dotenv.config({ path: envPath });

const SOMNIA_RPC_URL = 'https://dream-rpc.somnia.network';
const CHAIN_ID = 50312;

// Helper to resolve OpenZeppelin imports inside solc
function findImports(importPath: string) {
  try {
    let actualPath = '';
    if (importPath.startsWith('@openzeppelin/')) {
      // Find inside monorepo root node_modules (3 steps up from dist folder)
      actualPath = path.resolve(__dirname, '../../../node_modules', importPath);
    } else {
      actualPath = path.resolve(__dirname, '../../../contracts/src', importPath);
    }

    if (fs.existsSync(actualPath)) {
      return { contents: fs.readFileSync(actualPath, 'utf8') };
    }
    return { error: `File not found: ${actualPath}` };
  } catch (e: any) {
    return { error: `Exception: ${e.message}` };
  }
}

async function main() {
  console.log('🚀 Starting VeriSent Deployer for Somnia Testnet...');

  let privateKey = process.env.ORACLE_PRIVATE_KEY as Hex | undefined;

  // 1. Generate private key if not present
  if (!privateKey) {
    console.log('🔑 No ORACLE_PRIVATE_KEY found in apps/api/.env. Generating a new wallet...');
    privateKey = generatePrivateKey();
    const account = privateKeyToAccount(privateKey);

    const envContent = `\nPORT=4000\nORACLE_PRIVATE_KEY=${privateKey}\nSOMNIA_RPC_URL=${SOMNIA_RPC_URL}\n`;
    fs.writeFileSync(envPath, envContent, { flag: 'a' });
    
    console.log(`\n==================================================`);
    console.log(`✅ Generated New Wallet Address: ${account.address}`);
    console.log(`==================================================`);
    console.log(`👉 PLEASE FUND THIS ADDRESS WITH GAS FIRST!`);
    console.log(`   Go to the Somnia Shannon Faucet:`);
    console.log(`   https://cloud.google.com/application/web3/faucet/somnia/shannon`);
    console.log(`   or https://stakely.io/faucet/somnia-testnet-stt`);
    console.log(`\nOnce you have funded the wallet, re-run this script to deploy the contract!`);
    return;
  }

  const account = privateKeyToAccount(privateKey);
  console.log(`🔑 Using wallet address: ${account.address}`);

  // 2. Setup Viem clients
  const publicClient = createPublicClient({
    chain: {
      id: CHAIN_ID,
      name: 'Somnia Shannon Testnet',
      nativeCurrency: { name: 'Somnia Test Token', symbol: 'STT', decimals: 18 },
      rpcUrls: { default: { http: [SOMNIA_RPC_URL] } }
    },
    transport: http()
  });

  const walletClient = createWalletClient({
    account,
    chain: {
      id: CHAIN_ID,
      name: 'Somnia Shannon Testnet',
      nativeCurrency: { name: 'Somnia Test Token', symbol: 'STT', decimals: 18 },
      rpcUrls: { default: { http: [SOMNIA_RPC_URL] } }
    },
    transport: http()
  });

  // 3. Check wallet balance
  const balance = await publicClient.getBalance({ address: account.address });
  console.log(`💰 Current Balance: ${formatEther(balance)} STT`);

  if (balance === 0n) {
    console.log(`\n==================================================`);
    console.log(`❌ ERROR: Insufficient Balance (0 STT)`);
    console.log(`==================================================`);
    console.log(`👉 Please fund your wallet address: ${account.address}`);
    console.log(`   at the Somnia Shannon Faucet:`);
    console.log(`   https://cloud.google.com/application/web3/faucet/somnia/shannon`);
    console.log(`   or https://stakely.io/faucet/somnia-testnet-stt`);
    return;
  }

  // 4. Compile the smart contract using solc
  console.log('⚙️ Compiling SentimentOracle.sol...');
  const contractPath = path.resolve(__dirname, '../../../contracts/src/SentimentOracle.sol');
  if (!fs.existsSync(contractPath)) {
    console.error(`❌ Contract source file not found at: ${contractPath}`);
    return;
  }

  const sourceCode = fs.readFileSync(contractPath, 'utf8');

  const input = {
    language: 'Solidity',
    sources: {
      'SentimentOracle.sol': {
        content: sourceCode
      }
    },
    settings: {
      optimizer: {
        enabled: true,
        runs: 200
      },
      outputSelection: {
        '*': {
          '*': ['abi', 'evm.bytecode']
        }
      }
    }
  };

  const compiled = JSON.parse(solc.compile(JSON.stringify(input), { import: findImports }));

  if (compiled.errors) {
    let hasError = false;
    for (const err of compiled.errors) {
      console.log(`${err.severity === 'error' ? '❌' : '⚠️'} ${err.formattedMessage}`);
      if (err.severity === 'error') hasError = true;
    }
    if (hasError) {
      console.error('❌ Compilation failed.');
      return;
    }
  }

  const contractOutput = compiled.contracts['SentimentOracle.sol']['SentimentOracle'];
  const abi = contractOutput.abi;
  const bytecode = `0x${contractOutput.evm.bytecode.object}` as Hex;

  console.log('✅ Compilation successful!');

  // 5. Deploy the smart contract
  console.log('📡 Deploying SentimentOracle contract to Somnia Testnet...');
  
  try {
    const hash = await walletClient.deployContract({
      abi,
      bytecode,
      args: []
    });

    console.log(`📨 Deployment transaction sent! Tx Hash: ${hash}`);
    console.log('⏳ Waiting for confirmation (usually takes 2-5 seconds)...');

    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    const contractAddress = receipt.contractAddress;

    if (!contractAddress) {
      console.error('❌ Failed to retrieve deployed contract address.');
      return;
    }

    console.log(`\n==================================================`);
    console.log(`🎉 SUCCESS: SentimentOracle Deployed!`);
    console.log(`📍 Contract Address: ${contractAddress}`);
    console.log(`==================================================`);

    // Write Contract Address back to .env
    const currentEnv = fs.readFileSync(envPath, 'utf8');
    let updatedEnv = currentEnv;
    if (currentEnv.includes('ORACLE_CONTRACT_ADDRESS=')) {
      updatedEnv = currentEnv.replace(/ORACLE_CONTRACT_ADDRESS=.*/, `ORACLE_CONTRACT_ADDRESS=${contractAddress}`);
    } else {
      updatedEnv += `\nORACLE_CONTRACT_ADDRESS=${contractAddress}\n`;
    }
    fs.writeFileSync(envPath, updatedEnv);

    console.log('💾 Deployed address written to apps/api/.env.');

  } catch (err: any) {
    console.error('❌ Deployment transaction failed:', err.message || err);
  }
}

main().catch(console.error);
