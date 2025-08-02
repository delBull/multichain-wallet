from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from web3 import Web3
from eth_account import Account
from cryptography.fernet import Fernet
import os
import logging
import asyncio
import secrets
import base64
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Dict, Optional
import uuid
from datetime import datetime

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Network configurations for multi-chain support
NETWORKS = {
    "ethereum": {
        "name": "Ethereum Mainnet",
        "rpc_url": "https://rpc.ankr.com/eth",
        "chain_id": 1,
        "currency": "ETH",
        "explorer": "https://etherscan.io"
    },
    "polygon": {
        "name": "Polygon",
        "rpc_url": "https://rpc.ankr.com/polygon", 
        "chain_id": 137,
        "currency": "MATIC",
        "explorer": "https://polygonscan.com"
    },
    "arbitrum": {
        "name": "Arbitrum One",
        "rpc_url": "https://rpc.ankr.com/arbitrum",
        "chain_id": 42161,
        "currency": "ETH",
        "explorer": "https://arbiscan.io"
    },
    "optimism": {
        "name": "Optimism",
        "rpc_url": "https://rpc.ankr.com/optimism",
        "chain_id": 10,
        "currency": "ETH",
        "explorer": "https://optimistic.etherscan.io"
    }
}

# Initialize Web3 providers
providers = {}
for network, config in NETWORKS.items():
    try:
        providers[network] = Web3(Web3.HTTPProvider(config["rpc_url"]))
        # Test connection
        providers[network].eth.block_number
        logging.info(f"Connected to {network}")
    except Exception as e:
        logging.error(f"Failed to connect to {network}: {e}")
        providers[network] = None

# Security and wallet services
class SecurityService:
    def __init__(self):
        # Generate a simple encryption key for demo purposes
        self.encryption_key = os.getenv("ENCRYPTION_KEY")
        if not self.encryption_key:
            # Generate a new key and encode it as base64
            key = Fernet.generate_key()
            self.encryption_key = base64.b64encode(key).decode()
        
        # Decode the key if it's a string
        if isinstance(self.encryption_key, str):
            try:
                decoded_key = base64.b64decode(self.encryption_key.encode())
                self.cipher_suite = Fernet(decoded_key)
            except:
                # If decoding fails, generate a new key
                key = Fernet.generate_key()
                self.cipher_suite = Fernet(key)
        else:
            self.cipher_suite = Fernet(self.encryption_key)
    
    def encrypt_data(self, data: str) -> str:
        return self.cipher_suite.encrypt(data.encode()).decode()
    
    def decrypt_data(self, encrypted_data: str) -> str:
        return self.cipher_suite.decrypt(encrypted_data.encode()).decode()

class WalletService:
    def __init__(self):
        self.security_service = SecurityService()
    
    def create_random_wallet(self) -> Dict:
        """Create new random wallet with mnemonic"""
        Account.enable_unaudited_hdwallet_features()
        account, mnemonic = Account.create_with_mnemonic()
        
        encrypted_private_key = self.security_service.encrypt_data(account.key.hex())
        
        return {
            "address": account.address,
            "encrypted_private_key": encrypted_private_key,
            "mnemonic": mnemonic
        }
    
    def create_wallet_from_mnemonic(self, mnemonic: str) -> Dict:
        """Create wallet from mnemonic phrase"""
        try:
            Account.enable_unaudited_hdwallet_features()
            account = Account.from_mnemonic(mnemonic)
            
            encrypted_private_key = self.security_service.encrypt_data(account.key.hex())
            
            return {
                "address": account.address,
                "encrypted_private_key": encrypted_private_key,
                "mnemonic": mnemonic
            }
        except Exception as e:
            raise HTTPException(400, f"Invalid mnemonic: {str(e)}")
    
    def import_from_private_key(self, private_key: str) -> Dict:
        """Import wallet from private key"""
        try:
            account = Account.from_key(private_key)
            encrypted_private_key = self.security_service.encrypt_data(private_key)
            
            return {
                "address": account.address,
                "encrypted_private_key": encrypted_private_key
            }
        except Exception as e:
            raise HTTPException(400, f"Invalid private key: {str(e)}")

class MultiChainService:
    def __init__(self):
        self.providers = providers
    
    async def get_balance(self, network: str, address: str) -> Dict:
        """Get balance for specific network"""
        try:
            if network not in self.providers or self.providers[network] is None:
                return {
                    "network": network,
                    "balance": "0",
                    "currency": NETWORKS[network]["currency"],
                    "error": "Network not available"
                }
            
            provider = self.providers[network]
            balance_wei = provider.eth.get_balance(address)
            balance_eth = Web3.from_wei(balance_wei, 'ether')
            
            return {
                "network": network,
                "balance": str(balance_eth),
                "currency": NETWORKS[network]["currency"],
                "balance_wei": str(balance_wei)
            }
        except Exception as e:
            return {
                "network": network,
                "balance": "0",
                "currency": NETWORKS[network]["currency"],
                "error": str(e)
            }
    
    async def get_all_balances(self, address: str) -> List[Dict]:
        """Get balances across all supported networks"""
        tasks = []
        for network in NETWORKS.keys():
            tasks.append(self.get_balance(network, address))
        
        balances = await asyncio.gather(*tasks)
        return balances
    
    def estimate_gas(self, network: str, transaction: Dict) -> int:
        """Estimate gas for transaction"""
        try:
            if network not in self.providers or self.providers[network] is None:
                return 21000  # Default gas limit
            
            provider = self.providers[network]
            return provider.eth.estimate_gas(transaction)
        except Exception as e:
            logging.error(f"Gas estimation failed: {e}")
            return 21000  # Default gas limit

# Services initialization
wallet_service = WalletService()
multichain_service = MultiChainService()

# Create the main app
app = FastAPI(title="Web3 Wallet API", version="1.0.0")

# Create API router
api_router = APIRouter(prefix="/api")

# Pydantic models
class StatusCheck(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class StatusCheckCreate(BaseModel):
    client_name: str

class WalletCreateRequest(BaseModel):
    type: str  # "random", "mnemonic", "private_key"
    data: Optional[str] = None  # mnemonic or private key

class TransactionRequest(BaseModel):
    network: str
    to: str
    value: str
    gas_limit: Optional[int] = None
    gas_price: Optional[str] = None

# Original endpoints
@api_router.get("/")
async def root():
    return {"message": "Web3 Wallet API is running!"}

@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.dict()
    status_obj = StatusCheck(**status_dict)
    await db.status_checks.insert_one(status_obj.dict())
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    status_checks = await db.status_checks.find().to_list(1000)
    return [StatusCheck(**status_check) for status_check in status_checks]

# Wallet endpoints
@api_router.post("/wallet/create")
async def create_wallet(request: WalletCreateRequest):
    """Create new wallet or import existing"""
    try:
        if request.type == "random":
            wallet_data = wallet_service.create_random_wallet()
        elif request.type == "mnemonic" and request.data:
            wallet_data = wallet_service.create_wallet_from_mnemonic(request.data)
        elif request.type == "private_key" and request.data:
            wallet_data = wallet_service.import_from_private_key(request.data)
        else:
            raise HTTPException(400, "Invalid wallet creation type or missing data")
        
        return {"success": True, "wallet": wallet_data}
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Wallet creation failed: {str(e)}")

@api_router.get("/balances/{address}")
async def get_balances(address: str):
    """Get balances across all networks"""
    try:
        # Basic address validation
        if not address.startswith("0x") or len(address) != 42:
            raise HTTPException(400, "Invalid Ethereum address format")
        
        balances = await multichain_service.get_all_balances(address)
        return {"success": True, "balances": balances}
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Balance retrieval failed: {str(e)}")

@api_router.get("/networks")
async def get_networks():
    """Get supported networks"""
    return {"success": True, "networks": NETWORKS}

@api_router.post("/transaction/estimate")
async def estimate_transaction(request: TransactionRequest):
    """Estimate gas for transaction"""
    try:
        if request.network not in NETWORKS:
            raise HTTPException(400, "Unsupported network")
        
        # Basic validation
        if not request.to.startswith("0x") or len(request.to) != 42:
            raise HTTPException(400, "Invalid recipient address")
        
        try:
            value_wei = Web3.to_wei(float(request.value), 'ether')
        except ValueError:
            raise HTTPException(400, "Invalid amount")
        
        tx_data = {
            "to": request.to,
            "value": value_wei
        }
        
        gas_estimate = multichain_service.estimate_gas(request.network, tx_data)
        
        # Get current gas price if provider is available
        gas_price = "0"
        if providers[request.network]:
            try:
                gas_price = str(providers[request.network].eth.gas_price)
            except:
                gas_price = "20000000000"  # 20 gwei default
        
        return {
            "success": True,
            "gas_estimate": gas_estimate,
            "gas_price": gas_price,
            "estimated_fee": str(gas_estimate * int(gas_price))
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Gas estimation failed: {str(e)}")

# Include router
app.include_router(api_router)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()