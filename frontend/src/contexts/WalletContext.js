import React, { createContext, useContext, useState, useEffect } from 'react';
import { ethers } from 'ethers';
import axios from 'axios';

const WalletContext = createContext();

export const useWallet = () => {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within WalletProvider');
  }
  return context;
};

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Network configurations
const NETWORKS = {
  ethereum: {
    name: 'Ethereum',
    chainId: 1,
    rpcUrl: 'https://eth.llamarpc.com',
    currency: 'ETH',
    explorer: 'https://etherscan.io',
    icon: '⟠'
  },
  polygon: {
    name: 'Polygon',
    chainId: 137,
    rpcUrl: 'https://polygon.llamarpc.com',
    currency: 'MATIC',
    explorer: 'https://polygonscan.com',
    icon: '⬟'
  },
  arbitrum: {
    name: 'Arbitrum',
    chainId: 42161,
    rpcUrl: 'https://arb1.arbitrum.io/rpc',
    currency: 'ETH',
    explorer: 'https://arbiscan.io',
    icon: '◊'
  },
  optimism: {
    name: 'Optimism',
    chainId: 10,
    rpcUrl: 'https://mainnet.optimism.io',
    currency: 'ETH',
    explorer: 'https://optimistic.etherscan.io',
    icon: '🔴'
  }
};

export const WalletProvider = ({ children }) => {
  const [wallet, setWallet] = useState(null);
  const [balances, setBalances] = useState({});
  const [currentNetwork, setCurrentNetwork] = useState('ethereum');
  const [isConnected, setIsConnected] = useState(false);
  const [loading, setLoading] = useState(false);
  const [providers, setProviders] = useState({});
  const [error, setError] = useState('');

  // Initialize providers for all networks
  useEffect(() => {
    const initProviders = () => {
      const networkProviders = {};
      
      Object.entries(NETWORKS).forEach(([key, config]) => {
        try {
          // Create provider with fallback
          const provider = new ethers.JsonRpcProvider(config.rpcUrl);
          networkProviders[key] = provider;
        } catch (error) {
          console.error(`Failed to create provider for ${key}:`, error);
          networkProviders[key] = null;
        }
      });
      
      setProviders(networkProviders);
    };

    initProviders();
  }, []);

  // Create wallet from private key
  const createWalletFromPrivateKey = async (privateKey) => {
    try {
      setLoading(true);
      setError('');
      
      const walletInstance = new ethers.Wallet(privateKey);
      const connectedWallets = {};
      
      // Connect wallet to all network providers
      Object.entries(providers).forEach(([network, provider]) => {
        if (provider) {
          connectedWallets[network] = walletInstance.connect(provider);
        }
      });
      
      const walletData = {
        address: walletInstance.address,
        connectedWallets: connectedWallets,
        privateKey: privateKey // In production, this should be handled more securely
      };
      
      setWallet(walletData);
      setIsConnected(true);
      
      // Fetch balances
      await fetchAllBalances(walletInstance.address);
      
      return walletData;
    } catch (error) {
      console.error('Wallet creation failed:', error);
      setError('Failed to create wallet: ' + error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Connect to browser wallet (MetaMask)
  const connectBrowserWallet = async () => {
    try {
      if (!window.ethereum) {
        throw new Error('No wallet found. Please install MetaMask.');
      }

      setLoading(true);
      setError('');
      
      // Request account access
      await window.ethereum.request({ method: 'eth_requestAccounts' });
      
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const address = await signer.getAddress();
      
      const walletData = {
        address: address,
        signer: signer,
        provider: provider,
        type: 'browser'
      };
      
      setWallet(walletData);
      setIsConnected(true);
      
      // Fetch balances
      await fetchAllBalances(address);
      
      return walletData;
    } catch (error) {
      console.error('Browser wallet connection failed:', error);
      setError('Failed to connect wallet: ' + error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Create new random wallet
  const createRandomWallet = async () => {
    try {
      setLoading(true);
      setError('');
      
      const response = await axios.post(`${API}/wallet/create`, {
        type: 'random'
      });

      if (response.data.success) {
        const walletInfo = response.data.wallet;
        // For demo purposes, we'll use the private key directly
        // In production, implement proper decryption
        const privateKey = walletInfo.encrypted_private_key;
        return await createWalletFromPrivateKey(privateKey);
      } else {
        throw new Error('Failed to create wallet');
      }
    } catch (error) {
      console.error('Random wallet creation failed:', error);
      setError('Failed to create wallet: ' + error.message);
      throw error;
    }
  };

  // Import wallet from mnemonic
  const importFromMnemonic = async (mnemonic) => {
    try {
      setLoading(true);
      setError('');
      
      const response = await axios.post(`${API}/wallet/create`, {
        type: 'mnemonic',
        data: mnemonic
      });

      if (response.data.success) {
        const walletInfo = response.data.wallet;
        // For demo purposes, we'll use the private key directly
        const privateKey = walletInfo.encrypted_private_key;
        return await createWalletFromPrivateKey(privateKey);
      } else {
        throw new Error('Invalid mnemonic phrase');
      }
    } catch (error) {
      console.error('Mnemonic import failed:', error);
      setError('Failed to import wallet: ' + error.message);
      throw error;
    }
  };

  // Import wallet from private key
  const importFromPrivateKey = async (privateKey) => {
    try {
      setLoading(true);
      setError('');
      
      if (!privateKey.startsWith('0x')) {
        throw new Error('Private key must start with 0x');
      }
      
      return await createWalletFromPrivateKey(privateKey);
    } catch (error) {
      console.error('Private key import failed:', error);
      setError('Failed to import wallet: ' + error.message);
      throw error;
    }
  };

  // Fetch balances from backend API
  const fetchAllBalances = async (address) => {
    try {
      const response = await axios.get(`${API}/balances/${address}`);
      
      if (response.data.success) {
        const balanceMap = {};
        response.data.balances.forEach(balance => {
          balanceMap[balance.network] = balance;
        });
        setBalances(balanceMap);
        return balanceMap;
      }
    } catch (error) {
      console.error('Balance fetch failed:', error);
      setError('Failed to fetch balances');
    }
  };

  // Switch network
  const switchNetwork = async (networkKey) => {
    if (wallet?.type === 'browser' && window.ethereum) {
      try {
        const network = NETWORKS[networkKey];
        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: `0x${network.chainId.toString(16)}` }],
        });
      } catch (error) {
        console.error('Network switch failed:', error);
        setError('Failed to switch network');
      }
    }
    
    setCurrentNetwork(networkKey);
  };

  // Send transaction
  const sendTransaction = async (to, amount, gasLimit, gasPrice) => {
    try {
      if (!wallet) throw new Error('No wallet connected');
      
      setLoading(true);
      
      let txResponse;
      
      if (wallet.type === 'browser') {
        // Browser wallet transaction
        const transaction = {
          to: to,
          value: ethers.parseEther(amount),
          gasLimit: gasLimit,
          gasPrice: gasPrice
        };
        
        txResponse = await wallet.signer.sendTransaction(transaction);
      } else {
        // App wallet transaction
        const connectedWallet = wallet.connectedWallets[currentNetwork];
        if (!connectedWallet) {
          throw new Error('Wallet not connected to current network');
        }
        
        const transaction = {
          to: to,
          value: ethers.parseEther(amount),
          gasLimit: gasLimit || undefined,
          gasPrice: gasPrice || undefined
        };
        
        txResponse = await connectedWallet.sendTransaction(transaction);
      }
      
      const receipt = await txResponse.wait();
      
      // Refresh balances after transaction
      setTimeout(() => {
        if (wallet?.address) {
          fetchAllBalances(wallet.address);
        }
      }, 2000);
      
      return receipt;
    } catch (error) {
      console.error('Transaction failed:', error);
      setError('Transaction failed: ' + error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Estimate gas for transaction
  const estimateGas = async (to, amount) => {
    try {
      const response = await axios.post(`${API}/transaction/estimate`, {
        network: currentNetwork,
        to: to,
        value: amount
      });

      if (response.data.success) {
        return {
          gasEstimate: response.data.gas_estimate,
          gasPrice: response.data.gas_price,
          estimatedFee: response.data.estimated_fee
        };
      }
    } catch (error) {
      console.error('Gas estimation failed:', error);
      setError('Failed to estimate gas');
      return null;
    }
  };

  // Disconnect wallet
  const disconnect = () => {
    setWallet(null);
    setIsConnected(false);
    setBalances({});
    setError('');
  };

  // Clear error
  const clearError = () => {
    setError('');
  };

  const value = {
    wallet,
    balances,
    currentNetwork,
    networks: NETWORKS,
    isConnected,
    loading,
    error,
    providers,
    createRandomWallet,
    importFromMnemonic,
    importFromPrivateKey,
    connectBrowserWallet,
    switchNetwork,
    sendTransaction,
    estimateGas,
    fetchAllBalances,
    disconnect,
    clearError
  };

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
};