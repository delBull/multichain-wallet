import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWallet } from '../contexts/WalletContext';
import { 
  Wallet, 
  Send, 
  Download, 
  RefreshCw, 
  Copy, 
  Check, 
  LogOut, 
  Eye, 
  EyeOff,
  ArrowUpRight,
  ArrowDownLeft,
  Settings,
  Menu,
  X
} from 'lucide-react';

const Dashboard = () => {
  const navigate = useNavigate();
  const {
    wallet,
    balances,
    currentNetwork,
    networks,
    isConnected,
    loading,
    error,
    switchNetwork,
    fetchAllBalances,
    sendTransaction,
    estimateGas,
    disconnect,
    clearError
  } = useWallet();

  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showPrivateKey, setShowPrivateKey] = useState(false);
  const [sendModal, setSendModal] = useState(false);
  const [sendForm, setSendForm] = useState({
    to: '',
    amount: '',
    gasLimit: '',
    gasPrice: ''
  });
  const [gasEstimate, setGasEstimate] = useState(null);
  const [txStatus, setTxStatus] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Redirect if not connected
  useEffect(() => {
    if (!isConnected) {
      navigate('/');
    }
  }, [isConnected, navigate]);

  // Auto-refresh balances
  useEffect(() => {
    const interval = setInterval(() => {
      if (wallet?.address && !refreshing) {
        handleRefresh();
      }
    }, 30000); // Refresh every 30 seconds

    return () => clearInterval(interval);
  }, [wallet, refreshing]);

  const handleRefresh = async () => {
    if (!wallet?.address) return;
    
    setRefreshing(true);
    try {
      await fetchAllBalances(wallet.address);
    } catch (error) {
      console.error('Balance refresh failed:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const formatBalance = (balance, decimals = 4) => {
    const num = parseFloat(balance || '0');
    return num.toFixed(decimals);
  };

  const shortenAddress = (address) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const handleNetworkSwitch = (networkKey) => {
    switchNetwork(networkKey);
    setSidebarOpen(false);
  };

  const handleEstimateGas = async () => {
    if (!sendForm.to || !sendForm.amount) return;

    try {
      const estimate = await estimateGas(sendForm.to, sendForm.amount);
      if (estimate) {
        setGasEstimate(estimate);
        setSendForm(prev => ({
          ...prev,
          gasLimit: estimate.gasEstimate.toString(),
          gasPrice: estimate.gasPrice
        }));
      }
    } catch (error) {
      console.error('Gas estimation failed:', error);
    }
  };

  const handleSendTransaction = async () => {
    try {
      clearError();
      setTxStatus('preparing');

      const receipt = await sendTransaction(
        sendForm.to,
        sendForm.amount,
        sendForm.gasLimit,
        sendForm.gasPrice
      );

      setTxStatus('confirmed');
      console.log('Transaction confirmed:', receipt);

      // Reset form
      setSendForm({ to: '', amount: '', gasLimit: '', gasPrice: '' });
      setGasEstimate(null);
      setSendModal(false);
      
      setTimeout(() => setTxStatus(null), 3000);
    } catch (error) {
      console.error('Transaction failed:', error);
      setTxStatus('failed');
      setTimeout(() => setTxStatus(null), 3000);
    }
  };

  const handleDisconnect = () => {
    disconnect();
    navigate('/');
  };

  if (!wallet) return null;

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-black/20 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="text-white hover:text-white/70 lg:hidden"
              >
                {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
              <div className="flex items-center ml-4 lg:ml-0">
                <Wallet className="w-8 h-8 text-blue-400 mr-2" />
                <h1 className="text-xl font-bold text-white">Web3 Wallet</h1>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className="p-2 text-white/70 hover:text-white transition-colors"
              >
                <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={handleDisconnect}
                className="p-2 text-white/70 hover:text-white transition-colors"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <div className={`${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 fixed lg:static inset-y-0 left-0 z-50 w-64 bg-black/20 backdrop-blur-md border-r border-white/10 transition-transform duration-300 ease-in-out`}>
          <div className="flex flex-col h-full pt-16 lg:pt-0">
            <div className="p-6">
              <h2 className="text-lg font-semibold text-white mb-4">Networks</h2>
              <div className="space-y-2">
                {Object.entries(networks).map(([key, network]) => {
                  const balance = balances[key];
                  return (
                    <button
                      key={key}
                      onClick={() => handleNetworkSwitch(key)}
                      className={`w-full p-3 rounded-lg text-left transition-all ${
                        currentNetwork === key
                          ? 'bg-white/20 border border-white/30'
                          : 'bg-white/5 hover:bg-white/10 border border-transparent'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center">
                          <span className="text-lg mr-2">{network.icon}</span>
                          <span className="text-white font-medium text-sm">{network.name}</span>
                        </div>
                        {currentNetwork === key && (
                          <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                        )}
                      </div>
                      <div className="text-xs text-white/70">
                        {balance ? `${formatBalance(balance.balance)} ${balance.currency}` : 'Loading...'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Overlay for mobile sidebar */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Main Content */}
        <div className="flex-1 min-h-screen p-4 lg:p-8">
          <div className="max-w-4xl mx-auto">
            {/* Wallet Info Card */}
            <div className="wallet-card mb-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-white">Wallet Overview</h2>
                <div className={`network-badge network-${currentNetwork}`}>
                  {networks[currentNetwork]?.name}
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-sm text-white/70 mb-2 block">Address</label>
                  <div className="flex items-center space-x-2">
                    <span className="text-white font-mono text-sm">
                      {shortenAddress(wallet.address)}
                    </span>
                    <button
                      onClick={() => copyToClipboard(wallet.address)}
                      className="text-white/70 hover:text-white transition-colors"
                    >
                      {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                
                {wallet.privateKey && (
                  <div>
                    <label className="text-sm text-white/70 mb-2 block">Private Key</label>
                    <div className="flex items-center space-x-2">
                      <span className="text-white font-mono text-sm">
                        {showPrivateKey ? wallet.privateKey : '••••••••••••••••'}
                      </span>
                      <button
                        onClick={() => setShowPrivateKey(!showPrivateKey)}
                        className="text-white/70 hover:text-white transition-colors"
                      >
                        {showPrivateKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Balance Card */}
            <div className="wallet-card mb-6">
              <div className="text-center">
                <div className="balance-amount mb-2">
                  {balances[currentNetwork] ? (
                    `${formatBalance(balances[currentNetwork].balance)} ${balances[currentNetwork].currency}`
                  ) : (
                    'Loading...'
                  )}
                </div>
                <div className="balance-usd">
                  {networks[currentNetwork]?.name} Network
                </div>
                {balances[currentNetwork]?.error && (
                  <div className="text-red-400 text-sm mt-2">
                    Error: {balances[currentNetwork].error}
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              <button
                onClick={() => setSendModal(true)}
                className="btn-primary flex items-center justify-center space-x-2"
              >
                <ArrowUpRight className="w-5 h-5" />
                <span>Send</span>
              </button>
              
              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className="btn-secondary flex items-center justify-center space-x-2"
              >
                <ArrowDownLeft className="w-5 h-5" />
                <span>Refresh</span>
              </button>
            </div>

            {/* Transaction Status */}
            {txStatus && (
              <div className={`p-4 rounded-lg mb-6 ${
                txStatus === 'confirmed' ? 'bg-green-500/20 border border-green-500/30 text-green-300' :
                txStatus === 'failed' ? 'bg-red-500/20 border border-red-500/30 text-red-300' :
                'bg-blue-500/20 border border-blue-500/30 text-blue-300'
              }`}>
                {txStatus === 'preparing' && 'Preparing transaction...'}
                {txStatus === 'confirmed' && '✅ Transaction confirmed!'}
                {txStatus === 'failed' && '❌ Transaction failed!'}
              </div>
            )}

            {/* Error Display */}
            {error && (
              <div className="p-4 bg-red-500/20 border border-red-500/30 rounded-lg text-red-300 mb-6">
                {error}
              </div>
            )}

            {/* Multi-Chain Balances */}
            <div className="wallet-card">
              <h3 className="text-lg font-semibold text-white mb-4">All Networks</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {Object.entries(networks).map(([key, network]) => {
                  const balance = balances[key];
                  return (
                    <div
                      key={key}
                      className={`p-4 rounded-lg border transition-all cursor-pointer ${
                        currentNetwork === key
                          ? 'bg-white/20 border-white/30'
                          : 'bg-white/5 border-white/10 hover:bg-white/10'
                      }`}
                      onClick={() => switchNetwork(key)}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-2xl">{network.icon}</span>
                        {currentNetwork === key && (
                          <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                        )}
                      </div>
                      <h4 className="text-white font-medium text-sm mb-1">{network.name}</h4>
                      <div className="text-white/70 text-sm">
                        {balance ? (
                          `${formatBalance(balance.balance)} ${balance.currency}`
                        ) : (
                          'Loading...'
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Send Transaction Modal */}
      {sendModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="wallet-card w-full max-w-md">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold text-white">Send {networks[currentNetwork]?.currency}</h3>
              <button
                onClick={() => setSendModal(false)}
                className="text-white/70 hover:text-white"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm text-white/70 mb-2 block">Recipient Address</label>
                <input
                  type="text"
                  value={sendForm.to}
                  onChange={(e) => setSendForm(prev => ({ ...prev, to: e.target.value }))}
                  placeholder="0x..."
                  className="w-full input-field"
                />
              </div>

              <div>
                <label className="text-sm text-white/70 mb-2 block">
                  Amount ({networks[currentNetwork]?.currency})
                </label>
                <input
                  type="number"
                  step="0.000001"
                  value={sendForm.amount}
                  onChange={(e) => setSendForm(prev => ({ ...prev, amount: e.target.value }))}
                  placeholder="0.0"
                  className="w-full input-field"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-white/70 mb-2 block">Gas Limit</label>
                  <input
                    type="number"
                    value={sendForm.gasLimit}
                    onChange={(e) => setSendForm(prev => ({ ...prev, gasLimit: e.target.value }))}
                    placeholder="Auto"
                    className="w-full input-field"
                  />
                </div>
                <div>
                  <label className="text-sm text-white/70 mb-2 block">Gas Price (wei)</label>
                  <input
                    type="number"
                    value={sendForm.gasPrice}
                    onChange={(e) => setSendForm(prev => ({ ...prev, gasPrice: e.target.value }))}
                    placeholder="Auto"
                    className="w-full input-field"
                  />
                </div>
              </div>

              {gasEstimate && (
                <div className="p-3 bg-blue-500/20 border border-blue-500/30 rounded-lg text-blue-300 text-sm">
                  Estimated Fee: {formatBalance((parseInt(gasEstimate.estimatedFee) / 1e18).toString(), 6)} {networks[currentNetwork]?.currency}
                </div>
              )}

              <div className="flex space-x-3">
                <button
                  onClick={handleEstimateGas}
                  disabled={!sendForm.to || !sendForm.amount || loading}
                  className="flex-1 btn-secondary"
                >
                  Estimate Gas
                </button>
                <button
                  onClick={handleSendTransaction}
                  disabled={loading || !sendForm.to || !sendForm.amount}
                  className="flex-1 btn-primary"
                >
                  {loading ? 'Sending...' : 'Send'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;