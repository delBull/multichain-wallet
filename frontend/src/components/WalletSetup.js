import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWallet } from '../contexts/WalletContext';
import { Eye, EyeOff, Wallet, Download, Key, Smartphone, Copy, Check } from 'lucide-react';

const WalletSetup = () => {
  const navigate = useNavigate();
  const {
    createRandomWallet,
    importFromMnemonic,
    importFromPrivateKey,
    connectBrowserWallet,
    isConnected,
    loading,
    error,
    clearError
  } = useWallet();

  const [activeTab, setActiveTab] = useState('connect');
  const [privateKey, setPrivateKey] = useState('');
  const [mnemonic, setMnemonic] = useState('');
  const [showPrivateKey, setShowPrivateKey] = useState(false);
  const [newWallet, setNewWallet] = useState(null);
  const [copied, setCopied] = useState({ phrase: false, address: false });
  const [confirmed, setConfirmed] = useState(false);

  // Navigate to dashboard when wallet is connected
  useEffect(() => {
    if (isConnected) {
      navigate('/dashboard');
    }
  }, [isConnected, navigate]);

  const handleCreateRandom = async () => {
    try {
      clearError();
      const wallet = await createRandomWallet();
      setNewWallet(wallet);
      setActiveTab('backup');
    } catch (err) {
      console.error('Failed to create wallet:', err);
    }
  };

  const handleImportMnemonic = async () => {
    try {
      clearError();
      await importFromMnemonic(mnemonic.trim());
    } catch (err) {
      console.error('Failed to import from mnemonic:', err);
    }
  };

  const handleImportPrivateKey = async () => {
    try {
      clearError();
      await importFromPrivateKey(privateKey.trim());
    } catch (err) {
      console.error('Failed to import from private key:', err);
    }
  };

  const handleConnectBrowser = async () => {
    try {
      clearError();
      await connectBrowserWallet();
    } catch (err) {
      console.error('Failed to connect browser wallet:', err);
    }
  };

  const copyToClipboard = async (text, type) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(prev => ({ ...prev, [type]: true }));
      setTimeout(() => {
        setCopied(prev => ({ ...prev, [type]: false }));
      }, 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleContinue = async () => {
    if (confirmed && newWallet) {
      // Wallet is already created and stored in context
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full mb-4">
            <Wallet className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Web3 Wallet</h1>
          <p className="text-white/70">The best multi-chain wallet experience</p>
        </div>

        <div className="wallet-card">
          {/* Tab Navigation */}
          {activeTab !== 'backup' && (
            <div className="flex space-x-1 mb-6 bg-white/5 rounded-lg p-1">
              <button
                className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-all ${
                  activeTab === 'connect'
                    ? 'bg-white/20 text-white'
                    : 'text-white/70 hover:text-white hover:bg-white/10'
                }`}
                onClick={() => setActiveTab('connect')}
              >
                <Smartphone className="w-4 h-4 inline mr-2" />
                Connect
              </button>
              <button
                className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-all ${
                  activeTab === 'create'
                    ? 'bg-white/20 text-white'
                    : 'text-white/70 hover:text-white hover:bg-white/10'
                }`}
                onClick={() => setActiveTab('create')}
              >
                <Download className="w-4 h-4 inline mr-2" />
                Create
              </button>
              <button
                className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-all ${
                  activeTab === 'import'
                    ? 'bg-white/20 text-white'
                    : 'text-white/70 hover:text-white hover:bg-white/10'
                }`}
                onClick={() => setActiveTab('import')}
              >
                <Key className="w-4 h-4 inline mr-2" />
                Import
              </button>
            </div>
          )}

          {/* Error Display */}
          {error && (
            <div className="mb-4 p-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-300 text-sm">
              {error}
            </div>
          )}

          {/* Connect Tab */}
          {activeTab === 'connect' && (
            <div className="fade-in">
              <h3 className="text-xl font-semibold text-white mb-4">Connect Existing Wallet</h3>
              <p className="text-white/70 mb-6">Connect your MetaMask or other Web3 wallet</p>
              
              <button
                onClick={handleConnectBrowser}
                disabled={loading}
                className="w-full btn-primary flex items-center justify-center"
              >
                {loading ? (
                  <>
                    <div className="spinner mr-2"></div>
                    Connecting...
                  </>
                ) : (
                  <>
                    <Smartphone className="w-5 h-5 mr-2" />
                    Connect MetaMask
                  </>
                )}
              </button>
            </div>
          )}

          {/* Create Tab */}
          {activeTab === 'create' && (
            <div className="fade-in">
              <h3 className="text-xl font-semibold text-white mb-4">Create New Wallet</h3>
              <p className="text-white/70 mb-6">Generate a new wallet with seed phrase</p>
              
              <button
                onClick={handleCreateRandom}
                disabled={loading}
                className="w-full btn-primary flex items-center justify-center"
              >
                {loading ? (
                  <>
                    <div className="spinner mr-2"></div>
                    Creating...
                  </>
                ) : (
                  <>
                    <Download className="w-5 h-5 mr-2" />
                    Create New Wallet
                  </>
                )}
              </button>
            </div>
          )}

          {/* Import Tab */}
          {activeTab === 'import' && (
            <div className="fade-in">
              <h3 className="text-xl font-semibold text-white mb-4">Import Existing Wallet</h3>
              
              <div className="space-y-6">
                {/* Import from Seed Phrase */}
                <div>
                  <h4 className="text-white font-medium mb-3">From Seed Phrase</h4>
                  <textarea
                    value={mnemonic}
                    onChange={(e) => setMnemonic(e.target.value)}
                    placeholder="Enter your 12 or 24 word seed phrase"
                    rows={3}
                    className="w-full input-field resize-none"
                  />
                  <button
                    onClick={handleImportMnemonic}
                    disabled={loading || !mnemonic.trim()}
                    className="mt-2 w-full btn-secondary flex items-center justify-center"
                  >
                    {loading ? (
                      <>
                        <div className="spinner mr-2"></div>
                        Importing...
                      </>
                    ) : (
                      'Import from Seed Phrase'
                    )}
                  </button>
                </div>

                {/* Import from Private Key */}
                <div>
                  <h4 className="text-white font-medium mb-3">From Private Key</h4>
                  <div className="relative">
                    <input
                      type={showPrivateKey ? 'text' : 'password'}
                      value={privateKey}
                      onChange={(e) => setPrivateKey(e.target.value)}
                      placeholder="0x..."
                      className="w-full input-field pr-12"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPrivateKey(!showPrivateKey)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/50 hover:text-white"
                    >
                      {showPrivateKey ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  <button
                    onClick={handleImportPrivateKey}
                    disabled={loading || !privateKey.trim()}
                    className="mt-2 w-full btn-secondary flex items-center justify-center"
                  >
                    {loading ? (
                      <>
                        <div className="spinner mr-2"></div>
                        Importing...
                      </>
                    ) : (
                      'Import from Private Key'
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Backup Tab */}
          {activeTab === 'backup' && newWallet && (
            <div className="fade-in">
              <h3 className="text-xl font-semibold text-white mb-4">🔐 Secure Your Wallet</h3>
              
              <div className="mb-6 p-4 bg-yellow-500/20 border border-yellow-500/30 rounded-lg">
                <p className="text-yellow-300 text-sm">
                  <strong>Critical:</strong> Save this information securely. Anyone with access can control your wallet.
                </p>
              </div>

              <div className="space-y-4">
                {/* Seed Phrase */}
                {newWallet.mnemonic && (
                  <div>
                    <h4 className="text-white font-medium mb-2">Seed Phrase</h4>
                    <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                      <p className="text-white text-sm break-words leading-relaxed">
                        {newWallet.mnemonic}
                      </p>
                      <button
                        onClick={() => copyToClipboard(newWallet.mnemonic, 'phrase')}
                        className="mt-3 btn-secondary text-sm py-2 px-4 flex items-center"
                      >
                        {copied.phrase ? (
                          <><Check className="w-4 h-4 mr-1" /> Copied!</>
                        ) : (
                          <><Copy className="w-4 h-4 mr-1" /> Copy Phrase</>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Address */}
                <div>
                  <h4 className="text-white font-medium mb-2">Wallet Address</h4>
                  <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                    <p className="text-white text-sm break-all">
                      {newWallet.address}
                    </p>
                    <button
                      onClick={() => copyToClipboard(newWallet.address, 'address')}
                      className="mt-3 btn-secondary text-sm py-2 px-4 flex items-center"
                    >
                      {copied.address ? (
                        <><Check className="w-4 h-4 mr-1" /> Copied!</>
                      ) : (
                        <><Copy className="w-4 h-4 mr-1" /> Copy Address</>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Confirmation */}
              <div className="mt-6 space-y-4">
                <label className="flex items-center text-white">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(e) => setConfirmed(e.target.checked)}
                    className="mr-3 w-4 h-4 text-blue-600 bg-transparent border-2 border-white/30 rounded focus:ring-blue-500 focus:ring-2"
                  />
                  <span className="text-sm">I have safely stored my seed phrase and understand the risks</span>
                </label>
                
                <button
                  onClick={handleContinue}
                  disabled={!confirmed}
                  className="w-full btn-primary flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Wallet className="w-5 h-5 mr-2" />
                  Continue to Wallet
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WalletSetup;