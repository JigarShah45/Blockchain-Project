# KYC-Chain Web Interface

Complete web interface for the KYC blockchain system with customer and bank portals.

## Quick Start

### 1. Install Dependencies

```bash
cd web
npm install
```

### 2. Start Ganache

Open a terminal and run:

```bash
ganache
```

Keep this running in the background (port 8545).

### 3. Deploy Smart Contract

In a new terminal, from the root directory:

```bash
node src/deploy.js
```

This deploys the contract to Ganache and saves the address and ABI to `contract-info.json`.

### 4. Start Web Server

```bash
cd web
npm start
```

The server starts on **http://localhost:3000**

## System Architecture

The system has two separate portals:

### **Customer Portal** (`/customer.html`)
- **Sign Up**: Create customer account with username
- **Sign In**: Login with username and password
- **KYC Details**: View personal KYC information
- **View Requests**: See KYC requests from banks
  - Accept requests
  - Reject requests
  - Submit documents when request is accepted
  - Track verification status

### **Bank Portal** (`/bank.html`)
- **Sign Up**: Register bank with name, registration number, and password
- **Sign In**: Login with registration number and password
- **Home Tab**: Overview of bank activity
- **Details Tab**: View bank information and KYC count
- **Add KYC Tab**: Submit customer KYC details to system
- **View KYC Tab**: List and track all customers
- **Modify KYC Tab**: Update existing customer information

## Workflow

### Customer KYC Verification Flow

1. **Customer Registration**
   - Customer signs up at customer portal with username/password
   - Account created and stored in backend

2. **Bank Adds KYC Details**
   - Bank logs in to bank portal
   - Uses "Add KYC" tab to submit customer information
   - Data includes: First Name, Last Name, DOB, Gender, Mobile, Address, Occupation, Income

3. **Bank Requests KYC**
   - Bank initiates KYC request from blockchain
   - Request status: PENDING

4. **Customer Review**
   - Customer sees request in "View Requests" tab
   - Customer can ACCEPT or REJECT

5. **Document Submission**
   - After accepting, customer can submit documents
   - Request status changes to SUBMITTED

6. **Bank Verification**
   - Bank reviews submitted documents
   - Bank approves/verifies the KYC
   - Request status: VERIFIED
   - Customer marked as verified on blockchain

## Test Users

### Sample Customer Account
- **Username**: john_doe
- **Password**: password123

### Sample Bank Account
- **Bank Name**: First National Bank
- **Registration No**: FNB001
- **Password**: bank123

## Features

### Backend APIs

- `POST /api/customer/register` - Customer signup
- `POST /api/customer/login` - Customer login
- `GET /api/customer/profile` - Get customer KYC details
- `POST /api/bank/register` - Bank signup
- `POST /api/bank/login` - Bank login
- `GET /api/bank/profile` - Get bank details
- `POST /api/kyc/add` - Add customer KYC (bank only)
- `PUT /api/kyc/modify` - Update customer KYC
- `GET /api/kyc/records` - List KYC records (bank only)
- `GET /api/kyc/view/:username` - View customer KYC details

### Smart Contract Functions

**Registration:**
- `registerCustomer(username)` - Customer self-registers
- `registerBank(registrationNo)` - Bank self-registers

**KYC Request Workflow:**
- `requestKYC(customerAddress)` - Bank initiates request
- `acceptRequest(bankAddress)` - Customer accepts
- `rejectRequest(bankAddress)` - Customer rejects
- `submitKYC(bankAddress)` - Customer submits documents
- `verifyKYC(customerAddress)` - Bank approves after submission

**View Functions:**
- `getCustomerRequests(customerAddress)` - Get all requests for customer
- `getRequest(requestId)` - Get specific request details
- `isVerified(customerAddress)` - Check if customer is verified
- `getVerifier(customerAddress)` - Get verifying bank address

## Request Status States

- **PENDING**: Bank requested KYC, awaiting customer response
- **ACCEPTED**: Customer accepted the request
- **REJECTED**: Customer rejected the request
- **SUBMITTED**: Customer submitted documents, awaiting bank review
- **VERIFIED**: Bank approved and verified the KYC

## Technology Stack

- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Backend**: Node.js with Express.js
- **Blockchain**: Solidity Smart Contract
- **Web3**: Web3.js 4.16.0 for Ethereum interaction
- **Authentication**: PBKDF2 SHA512 password hashing
- **Network**: Ganache (local Ethereum testnet)

To switch accounts in MetaMask:
1. Connect MetaMask to Ganache
2. Click account switcher
3. Select different account

## Technical Details

### Frontend Stack
- **HTML5/CSS3**: Modern UI with responsive design
- **JavaScript**: Web3.js integration
- **Web3.js v4**: Blockchain interaction

### Backend Stack
- **Node.js + Express**: Simple server
- **Static file serving**: HTML, CSS, JS

### How It Works

1. Web interface loads `contract-info.json` from Node.js
2. Connects to Ganache at `http://127.0.0.1:8545`
3. User interactions call contract methods via Web3.js
4. Transactions are signed by the currently selected account
5. Results are displayed in real-time

## Troubleshooting

### "Failed to connect to blockchain"
- Make sure Ganache is running
- Check that it's running on `http://127.0.0.1:8545`
- Restart Ganache if needed

### "Contract not found"
- Make sure you ran `node src/deploy.js`
- Ensure `contract-info.json` exists in project root
- Try redeploying the contract

### Transactions failing
- Check that you're using the correct account
- Ensure account has sufficient gas (Ganache provides 100 ETH per account)
- Verify account is registered as a bank before adding customers

### Wrong contract address
- Edit `server.js` to use the correct path to `contract-info.json`
- The default path is `../contract-info.json` from the `web` directory

## Features Coming Soon

- [ ] MetaMask integration for testnet
- [ ] Export customer records
- [ ] Transaction history
- [ ] Mobile-friendly improvements
- [ ] Dark mode
- [ ] Multi-language support
- [ ] Document upload and storage
- [ ] Advanced search and filtering

## File Structure

```
web/
├── public/
│   ├── index.html      # Main UI
│   └── app.js          # Frontend logic
├── package.json        # Dependencies
└── server.js           # Express server
```

## Development

To modify the interface:

1. Edit `public/index.html` for UI changes
2. Edit `public/app.js` for smart contract interactions
3. Changes are hot-reloaded (refresh browser)

## License

MIT
