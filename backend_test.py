#!/usr/bin/env python3
"""
Comprehensive Backend API Testing for Web3 Wallet
Tests all backend endpoints with various scenarios including error handling
"""

import requests
import json
import time
from typing import Dict, Any

# Backend URL from environment
BACKEND_URL = "https://5039f0a1-eed8-4633-a8d0-15b76598c95b.preview.emergentagent.com/api"

class BackendTester:
    def __init__(self):
        self.test_results = []
        self.test_wallet_address = None
        self.test_private_key = None
        
    def log_test(self, test_name: str, success: bool, details: str, response_data: Any = None):
        """Log test results"""
        result = {
            "test": test_name,
            "success": success,
            "details": details,
            "response_data": response_data,
            "timestamp": time.strftime("%Y-%m-%d %H:%M:%S")
        }
        self.test_results.append(result)
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}: {details}")
        
    def test_root_endpoint(self):
        """Test the root API endpoint"""
        try:
            response = requests.get(f"{BACKEND_URL}/")
            if response.status_code == 200:
                data = response.json()
                if "message" in data:
                    self.log_test("Root Endpoint", True, f"API is running: {data['message']}", data)
                else:
                    self.log_test("Root Endpoint", False, "Missing message in response", data)
            else:
                self.log_test("Root Endpoint", False, f"HTTP {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("Root Endpoint", False, f"Connection error: {str(e)}")
    
    def test_networks_endpoint(self):
        """Test the networks endpoint"""
        try:
            response = requests.get(f"{BACKEND_URL}/networks")
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "networks" in data:
                    networks = data["networks"]
                    expected_networks = ["ethereum", "polygon", "arbitrum", "optimism"]
                    
                    if all(net in networks for net in expected_networks):
                        self.log_test("Networks Endpoint", True, f"All {len(networks)} networks available", networks)
                    else:
                        missing = [net for net in expected_networks if net not in networks]
                        self.log_test("Networks Endpoint", False, f"Missing networks: {missing}", networks)
                else:
                    self.log_test("Networks Endpoint", False, "Invalid response format", data)
            else:
                self.log_test("Networks Endpoint", False, f"HTTP {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("Networks Endpoint", False, f"Connection error: {str(e)}")
    
    def test_wallet_creation_random(self):
        """Test random wallet creation"""
        try:
            payload = {"type": "random"}
            response = requests.post(f"{BACKEND_URL}/wallet/create", json=payload)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "wallet" in data:
                    wallet = data["wallet"]
                    required_fields = ["address", "encrypted_private_key", "mnemonic"]
                    
                    if all(field in wallet for field in required_fields):
                        # Store for later tests
                        self.test_wallet_address = wallet["address"]
                        self.test_private_key = wallet["encrypted_private_key"]
                        
                        # Validate address format
                        if wallet["address"].startswith("0x") and len(wallet["address"]) == 42:
                            # Validate mnemonic (should be 12 words)
                            mnemonic_words = wallet["mnemonic"].split()
                            if len(mnemonic_words) == 12:
                                self.log_test("Random Wallet Creation", True, 
                                            f"Wallet created successfully: {wallet['address']}", wallet)
                            else:
                                self.log_test("Random Wallet Creation", False, 
                                            f"Invalid mnemonic length: {len(mnemonic_words)} words", wallet)
                        else:
                            self.log_test("Random Wallet Creation", False, "Invalid address format", wallet)
                    else:
                        missing = [f for f in required_fields if f not in wallet]
                        self.log_test("Random Wallet Creation", False, f"Missing fields: {missing}", wallet)
                else:
                    self.log_test("Random Wallet Creation", False, "Invalid response format", data)
            else:
                self.log_test("Random Wallet Creation", False, f"HTTP {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("Random Wallet Creation", False, f"Connection error: {str(e)}")
    
    def test_wallet_creation_private_key(self):
        """Test wallet import from private key"""
        try:
            # Use a test private key (this is a well-known test key, never use in production)
            test_private_key = "0x4c0883a69102937d6231471b5dbb6204fe5129617082792ae468d01a3f362318"
            expected_address = "0x2c7536E3605D9C16a7a3D7b1898e529396a65c23"
            
            payload = {"type": "private_key", "data": test_private_key}
            response = requests.post(f"{BACKEND_URL}/wallet/create", json=payload)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "wallet" in data:
                    wallet = data["wallet"]
                    
                    if wallet.get("address") == expected_address:
                        self.log_test("Private Key Import", True, 
                                    f"Wallet imported successfully: {wallet['address']}", wallet)
                    else:
                        self.log_test("Private Key Import", False, 
                                    f"Address mismatch. Expected: {expected_address}, Got: {wallet.get('address')}", wallet)
                else:
                    self.log_test("Private Key Import", False, "Invalid response format", data)
            else:
                self.log_test("Private Key Import", False, f"HTTP {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("Private Key Import", False, f"Connection error: {str(e)}")
    
    def test_wallet_creation_mnemonic(self):
        """Test wallet import from mnemonic"""
        try:
            # Use a test mnemonic (this is a well-known test mnemonic, never use in production)
            test_mnemonic = "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about"
            expected_address = "0x9858EfFD232B4033E47d90003D41EC34EcaEda94"
            
            payload = {"type": "mnemonic", "data": test_mnemonic}
            response = requests.post(f"{BACKEND_URL}/wallet/create", json=payload)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "wallet" in data:
                    wallet = data["wallet"]
                    
                    if wallet.get("address") == expected_address:
                        self.log_test("Mnemonic Import", True, 
                                    f"Wallet imported successfully: {wallet['address']}", wallet)
                    else:
                        self.log_test("Mnemonic Import", False, 
                                    f"Address mismatch. Expected: {expected_address}, Got: {wallet.get('address')}", wallet)
                else:
                    self.log_test("Mnemonic Import", False, "Invalid response format", data)
            else:
                self.log_test("Mnemonic Import", False, f"HTTP {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("Mnemonic Import", False, f"Connection error: {str(e)}")
    
    def test_balance_fetching(self):
        """Test balance fetching for a valid address"""
        try:
            # Use Vitalik's address as a test address (publicly known)
            test_address = "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045"
            
            response = requests.get(f"{BACKEND_URL}/balances/{test_address}")
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success") and "balances" in data:
                    balances = data["balances"]
                    
                    if isinstance(balances, list) and len(balances) > 0:
                        # Check if all expected networks are present
                        networks_found = [b["network"] for b in balances]
                        expected_networks = ["ethereum", "polygon", "arbitrum", "optimism"]
                        
                        if all(net in networks_found for net in expected_networks):
                            # Check balance format
                            valid_balances = all(
                                "balance" in b and "currency" in b and "network" in b 
                                for b in balances
                            )
                            
                            if valid_balances:
                                self.log_test("Balance Fetching", True, 
                                            f"Retrieved balances for {len(balances)} networks", balances)
                            else:
                                self.log_test("Balance Fetching", False, "Invalid balance format", balances)
                        else:
                            missing = [net for net in expected_networks if net not in networks_found]
                            self.log_test("Balance Fetching", False, f"Missing networks: {missing}", balances)
                    else:
                        self.log_test("Balance Fetching", False, "Empty or invalid balances array", balances)
                else:
                    self.log_test("Balance Fetching", False, "Invalid response format", data)
            else:
                self.log_test("Balance Fetching", False, f"HTTP {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("Balance Fetching", False, f"Connection error: {str(e)}")
    
    def test_transaction_estimation(self):
        """Test transaction gas estimation"""
        try:
            # Test transaction parameters
            payload = {
                "network": "ethereum",
                "to": "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045",
                "value": "0.001"
            }
            
            response = requests.post(f"{BACKEND_URL}/transaction/estimate", json=payload)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success"):
                    required_fields = ["gas_estimate", "gas_price", "estimated_fee"]
                    
                    if all(field in data for field in required_fields):
                        # Validate that values are reasonable
                        gas_estimate = data["gas_estimate"]
                        gas_price = data["gas_price"]
                        
                        if isinstance(gas_estimate, int) and gas_estimate > 0:
                            if isinstance(gas_price, str) and int(gas_price) > 0:
                                self.log_test("Transaction Estimation", True, 
                                            f"Gas estimate: {gas_estimate}, Gas price: {gas_price}", data)
                            else:
                                self.log_test("Transaction Estimation", False, "Invalid gas price format", data)
                        else:
                            self.log_test("Transaction Estimation", False, "Invalid gas estimate", data)
                    else:
                        missing = [f for f in required_fields if f not in data]
                        self.log_test("Transaction Estimation", False, f"Missing fields: {missing}", data)
                else:
                    self.log_test("Transaction Estimation", False, "Success flag is false", data)
            else:
                self.log_test("Transaction Estimation", False, f"HTTP {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("Transaction Estimation", False, f"Connection error: {str(e)}")
    
    def test_error_handling(self):
        """Test various error scenarios"""
        
        # Test invalid wallet creation type
        try:
            payload = {"type": "invalid_type"}
            response = requests.post(f"{BACKEND_URL}/wallet/create", json=payload)
            
            if response.status_code == 400:
                self.log_test("Error Handling - Invalid Wallet Type", True, 
                            "Correctly rejected invalid wallet type", response.json())
            else:
                self.log_test("Error Handling - Invalid Wallet Type", False, 
                            f"Expected 400, got {response.status_code}")
        except Exception as e:
            self.log_test("Error Handling - Invalid Wallet Type", False, f"Connection error: {str(e)}")
        
        # Test invalid address format for balance
        try:
            response = requests.get(f"{BACKEND_URL}/balances/invalid_address")
            
            if response.status_code == 400:
                self.log_test("Error Handling - Invalid Address", True, 
                            "Correctly rejected invalid address", response.json())
            else:
                self.log_test("Error Handling - Invalid Address", False, 
                            f"Expected 400, got {response.status_code}")
        except Exception as e:
            self.log_test("Error Handling - Invalid Address", False, f"Connection error: {str(e)}")
        
        # Test invalid network for transaction estimation
        try:
            payload = {
                "network": "invalid_network",
                "to": "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045",
                "value": "0.001"
            }
            response = requests.post(f"{BACKEND_URL}/transaction/estimate", json=payload)
            
            if response.status_code == 400:
                self.log_test("Error Handling - Invalid Network", True, 
                            "Correctly rejected invalid network", response.json())
            else:
                self.log_test("Error Handling - Invalid Network", False, 
                            f"Expected 400, got {response.status_code}")
        except Exception as e:
            self.log_test("Error Handling - Invalid Network", False, f"Connection error: {str(e)}")
    
    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting comprehensive backend API testing...")
        print(f"Backend URL: {BACKEND_URL}")
        print("=" * 60)
        
        # Basic connectivity
        self.test_root_endpoint()
        self.test_networks_endpoint()
        
        # Wallet creation and import
        self.test_wallet_creation_random()
        self.test_wallet_creation_private_key()
        self.test_wallet_creation_mnemonic()
        
        # Balance and transaction features
        self.test_balance_fetching()
        self.test_transaction_estimation()
        
        # Error handling
        self.test_error_handling()
        
        # Summary
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        
        total_tests = len(self.test_results)
        passed_tests = sum(1 for result in self.test_results if result["success"])
        failed_tests = total_tests - passed_tests
        
        print(f"Total Tests: {total_tests}")
        print(f"Passed: {passed_tests} ✅")
        print(f"Failed: {failed_tests} ❌")
        print(f"Success Rate: {(passed_tests/total_tests)*100:.1f}%")
        
        if failed_tests > 0:
            print("\n❌ FAILED TESTS:")
            for result in self.test_results:
                if not result["success"]:
                    print(f"  - {result['test']}: {result['details']}")
        
        return {
            "total": total_tests,
            "passed": passed_tests,
            "failed": failed_tests,
            "success_rate": (passed_tests/total_tests)*100,
            "results": self.test_results
        }

if __name__ == "__main__":
    tester = BackendTester()
    results = tester.run_all_tests()
    
    # Save results to file
    with open("/app/backend_test_results.json", "w") as f:
        json.dump(results, f, indent=2)
    
    print(f"\n📁 Detailed results saved to: /app/backend_test_results.json")