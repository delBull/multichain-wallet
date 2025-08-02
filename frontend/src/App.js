import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { WalletProvider } from './contexts/WalletContext';
import WalletSetup from './components/WalletSetup';
import Dashboard from './components/Dashboard';
import './App.css';

function App() {
  return (
    <WalletProvider>
      <div className="App min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
        <Router>
          <Routes>
            <Route path="/" element={<WalletSetup />} />
            <Route path="/dashboard" element={<Dashboard />} />
          </Routes>
        </Router>
      </div>
    </WalletProvider>
  );
}

export default App;