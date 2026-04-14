# 🚀 KYC-Chain Web Interface - Quick Setup

## 5-Minute Setup Guide

### Step 1: Install Web Dependencies

```powershell
cd web
npm install
```

### Step 2: Make Sure Smart Contract is Deployed

```powershell
cd ..
node src/deploy.js
```

You should see:
```
✓ Compiled
✓ Deployed at: 0x...
✓ Saved to contract-info.json
```

### Step 3: Start Web Server

```powershell
cd web
npm start
```

You should see:
```
✓ KYC-Chain Web Interface running at http://localhost:3000
✓ Make sure Ganache is running on http://127.0.0.1:8545
```

### Step 4: Open Browser

Go to: **http://localhost:3000**

---

## Usage Scenarios

### Scenario 1: Register a Bank

**Terminal Setup:**
- Terminal 1: Ganache running
- Terminal 2: Node.js server running
- Browser: http://localhost:3000

**Steps:**
1. Get bank account address from Ganache (copy any account except #0)
2. Go to **Admin** tab
3. Enter:
   - Bank Name: `HDFC Bank`
   - Bank Address: `0x...` (paste account address)
4. Click **Register Bank**
5. Page shows: ✅ Bank registered successfully!
6. Bank appears in "Registered Banks" table

### Scenario 2: Add a Customer

**Requirements:**
- Bank must be registered first
- Must be logged in as that bank's account

**Steps:**
1. Switch to bank account in Ganache/MetaMask
2. Go to **Bank** tab → **Add Customer** section
3. Enter:
   - Customer Name: `Alice`
   - KYC Document Data: `customer-kyc-data-12345`
4. Click **Add Customer**
5. See: ✅ Customer added successfully!

### Scenario 3: Verify a Customer

**Steps:**
1. Stay logged in as the bank
2. Go to **Bank** tab → **Verify Customer** section
3. Enter customer name: `Alice`
4. Click **Verify Customer**
5. See: ✅ Customer verified successfully!

### Scenario 4: Retrieve Customer Data

**Steps:**
1. Go to **View Data** tab
2. Enter customer name: `Alice`
3. Click **Retrieve Customer Data**
4. See customer information:
   - Document hash
   - Verification status: ✅ Verified
   - Verified by: bank address

---

## Terminology Guide

| Term | Meaning |
|------|---------|
| Admin | Contract deployer (Account 0 from Ganache) |
| Bank | Registered financial institution |
| Customer | Individual undergoing KYC verification |
| KYC | Know Your Customer verification |
| Hash | Unique identifier for data |
| Verified | Customer has been reviewed by a bank |

---

## Common Issues & Fixes

### Issue: "Failed to connect to blockchain"

**Solution:**
- Check Ganache is running (`ganache` in terminal)
- Verify it's on `http://127.0.0.1:8545`
- Restart Ganache

### Issue: "Contract not found"

**Solution:**
- Ensure you ran `node src/deploy.js`
- Check `contract-info.json` exists in project root
- Run deployment again

### Issue: Transactions keep failing

**Solution:**
- Make sure you're using the correct account
- Verify account is registered as a bank
- Check account has enough gas (100 ETH per account in Ganache)

### Issue: "Only admin can register banks"

**Solution:**
- Use Account 0 (admin account) for registering banks
- Use other accounts (1, 2, 3...) for bank operations

---

## Testing the Full Flow

```
1. Deploy contract:
   node src/deploy.js

2. Start web server:
   npm start (in web directory)

3. In browser (http://localhost:3000):
   
   Admin Tab:
   ✓ Register "HDFC Bank" with Account 1
   ✓ Register "ICICI Bank" with Account 2
   ✓ See both banks in the list
   
   Bank Tab (switch to Account 1):
   ✓ Add customer "Alice"
   ✓ Add customer "Bob"
   ✓ Verify "Alice"
   ✓ Try to add "Alice" again (should fail)
   
   View Data Tab:
   ✓ Retrieve "Alice" - should show verified
   ✓ Retrieve "Bob" - should show not verified
   ✓ Try to retrieve non-existent customer (should fail)
```

---

## Architecture

```
Browser (http://localhost:3000)
    ↓
    ↓ fetch() & Web3.js
    ↓
Express.js Server (port 3000)
    ↓
    ├─ Serves HTML/CSS/JS
    ├─ API endpoint for contract-info
    └─ Reads contract-info.json
    ↓
Ganache (http://127.0.0.1:8545)
    ↓
Smart Contract (KYC.sol)
    ↓
Blockchain State
```

---

## Files Created

```
web/
├── public/
│   ├── index.html      # Beautiful UI (responsive design)
│   └── app.js          # Web3 interactions
├── server.js           # Express backend
└── package.json        # Dependencies
```

---

**Happy KYC-ing! 🎉**
