// Global variables
let web3;
let contract;
let currentAccount;
let allAccounts = [];
let contractAddress;
let contractABI;

// Initialize on page load
document.addEventListener('DOMContentLoaded', async () => {
    await initWeb3();
});

// Initialize Web3 connection
async function initWeb3() {
    try {
        // Get contract info from backend
        const response = await fetch('/api/contract-info');
        const data = await response.json();
        contractAddress = data.address;
        contractABI = data.abi;

        // Initialize Web3
        web3 = new Web3('http://127.0.0.1:8545');
        contract = new web3.eth.Contract(contractABI, contractAddress);

        // Get all accounts
        allAccounts = await web3.eth.getAccounts();
        if (allAccounts.length === 0) {
            throw new Error('No accounts found in Ganache');
        }

        currentAccount = allAccounts[0];

        // Update UI
        document.getElementById('contractAddr').textContent = contractAddress;
        
        // Show available accounts selector
        populateAccountSelector();
        
        updateStatus(true);

        console.log('✓ Web3 initialized');
        console.log('Contract:', contractAddress);
        console.log('Accounts:', allAccounts);
        console.log('Current Account:', currentAccount);
    } catch (error) {
        console.error('Failed to initialize Web3:', error);
        updateStatus(false);
        showResult('admin', 'error', 'Failed to connect to blockchain. Make sure Ganache is running!');
    }
}

// Populate account selector
function populateAccountSelector() {
    const selector = document.getElementById('accountSelector');
    selector.innerHTML = '';
    
    allAccounts.forEach((account, index) => {
        const role = index === 0 ? '👑 Admin' : `🏦 Bank ${index}`;
        const option = document.createElement('option');
        option.value = account;
        option.textContent = `${role}: ${account}`;
        selector.appendChild(option);
    });
    
    selector.value = currentAccount;
}

// Switch account
function switchAccount() {
    const selector = document.getElementById('accountSelector');
    currentAccount = selector.value;
    console.log('Switched to account:', currentAccount);
}

// Update connection status
function updateStatus(connected) {
    const status = document.getElementById('status');
    if (connected) {
        status.textContent = 'Connected';
        status.className = 'status connected';
    } else {
        status.textContent = 'Disconnected';
        status.className = 'status disconnected';
    }
}

// Tab switching
function showTab(tabName) {
    // Hide all tabs
    const tabs = document.querySelectorAll('.tab-content');
    tabs.forEach(tab => tab.classList.remove('active'));

    // Remove active class from buttons
    const buttons = document.querySelectorAll('.tab-btn');
    buttons.forEach(btn => btn.classList.remove('active'));

    // Show selected tab
    document.getElementById(tabName).classList.add('active');
    event.target.classList.add('active');
}

// Utility: Convert string to bytes32 hash
function stringToBytes32(str) {
    return web3.utils.keccak256(web3.utils.utf8ToHex(str));
}

// Utility: Show results
function showResult(tab, type, message) {
    const resultElement = document.getElementById(tab + 'Result');
    resultElement.textContent = message;
    resultElement.className = 'result ' + type;
}

// Utility: Show loading
function showLoading(elementId, show = true) {
    const loading = document.getElementById(elementId);
    if (show) {
        loading.classList.add('show');
    } else {
        loading.classList.remove('show');
    }
}

// ===== ADMIN FUNCTIONS =====

// Register a bank
async function registerBank() {
    const bankName = document.getElementById('bankName').value.trim();
    const bankAddress = document.getElementById('bankAddress').value.trim();

    if (!bankName || !bankAddress) {
        showResult('admin', 'error', '❌ Please fill in all fields');
        return;
    }

    if (!web3.utils.isAddress(bankAddress)) {
        showResult('admin', 'error', '❌ Invalid Ethereum address');
        return;
    }

    showLoading('adminLoading', true);
    showResult('admin', 'info', '');

    try {
        const bankNameHash = stringToBytes32(bankName);

        const tx = await contract.methods.addBank(bankNameHash, bankAddress)
            .send({ from: currentAccount, gas: 300000 });

        document.getElementById('bankName').value = '';
        document.getElementById('bankAddress').value = '';

        showResult('admin', 'success', 
            `✅ Bank registered successfully!\n\nTransaction: ${tx.transactionHash}\n\nBank: ${bankName}\nAddress: ${bankAddress}`);

        // Refresh banks list
        setTimeout(listBanks, 1000);
    } catch (error) {
        console.error(error);
        showResult('admin', 'error', `❌ Error: ${error.message}`);
    } finally {
        showLoading('adminLoading', false);
    }
}

// List all banks
async function listBanks() {
    showLoading('adminLoading', true);

    try {
        const bankCount = await contract.methods.getBankCount().call();
        const banksList = document.getElementById('banksList');
        banksList.innerHTML = '';

        if (bankCount === '0') {
            showResult('admin', 'info', 'No banks registered yet');
            document.getElementById('banksTable').style.display = 'none';
            return;
        }

        for (let i = 0; i < parseInt(bankCount); i++) {
            const bankAddr = await contract.methods.getBankAt(i).call();
            const bank = await contract.methods.banks(bankAddr).call();

            const row = `
                <tr>
                    <td>${bankAddr}</td>
                    <td>${bank.nameHash.slice(0, 16)}...</td>
                    <td>${bank.kycCount.toString()}</td>
                    <td>${bank.upvotes.toString()}</td>
                    <td><span style="color: ${bank.isAllowed ? 'green' : 'red'}">${bank.isAllowed ? '✓ Active' : 'Inactive'}</span></td>
                </tr>
            `;
            banksList.innerHTML += row;
        }

        document.getElementById('banksTable').style.display = 'table';
        showResult('admin', 'success', `✓ Found ${bankCount} bank(s)`);
    } catch (error) {
        console.error(error);
        showResult('admin', 'error', `❌ Error: ${error.message}`);
    } finally {
        showLoading('adminLoading', false);
    }
}

// ===== BANK FUNCTIONS =====

// Request KYC from customer
async function requestKYC() {
    const customerAddress = document.getElementById('kycCustomerAddress').value.trim();
    const customerName = document.getElementById('kycCustomerName').value.trim();

    if (!customerAddress || !customerName) {
        showResult('request', 'error', '❌ Please fill in all fields');
        return;
    }

    if (!web3.utils.isAddress(customerAddress)) {
        showResult('request', 'error', '❌ Invalid Ethereum address');
        return;
    }

    showLoading('requestLoading', true);

    try {
        const customerNameHash = stringToBytes32(customerName);

        const tx = await contract.methods.requestKYC(customerAddress, customerNameHash)
            .send({ from: currentAccount, gas: 300000 });

        document.getElementById('kycCustomerAddress').value = '';
        document.getElementById('kycCustomerName').value = '';

        showResult('request', 'success',
            `✅ KYC request sent successfully!\n\nTransaction: ${tx.transactionHash}\n\nCustomer: ${customerName}`);
    } catch (error) {
        console.error(error);
        showResult('request', 'error', `❌ Error: ${error.message}`);
    } finally {
        showLoading('requestLoading', false);
    }
}

// List pending/submitted requests from the bank's perspective
async function listPendingRequests() {
    showLoading('pendingLoading', true);

    try {
        // We need to get all requests from banks that haven't been verified yet
        // This is a limitation - we'd need an on-chain backing of requests per bank
        // For now, we'll show a message
        document.getElementById('noPendingRequests').style.display = 'block';
        document.getElementById('pendingRequestsTable').style.display = 'none';
        showResult('pending', 'info', 'ℹ️ To view pending requests, check individual customer submissions');
    } catch (error) {
        console.error(error);
        showResult('pending', 'error', `❌ Error: ${error.message}`);
    } finally {
        showLoading('pendingLoading', false);
    }
}

// Accept KYC (bank approves after customer submits)
async function acceptKYC(customerAddress) {
    if (!confirm('Are you sure you want to accept this KYC submission?')) {
        return;
    }

    try {
        const tx = await contract.methods.acceptKYC(customerAddress)
            .send({ from: currentAccount, gas: 300000 });

        showResult('pending', 'success',
            `✅ KYC accepted successfully!\n\nTransaction: ${tx.transactionHash}`);
        
        setTimeout(listPendingRequests, 1500);
    } catch (error) {
        console.error(error);
        showResult('pending', 'error', `❌ Error: ${error.message}`);
    }
}

// Reject KYC
async function rejectKYC(customerAddress) {
    if (!confirm('Are you sure you want to reject this KYC?')) {
        return;
    }

    try {
        const tx = await contract.methods.rejectKYC(customerAddress)
            .send({ from: currentAccount, gas: 300000 });

        showResult('pending', 'success',
            `✅ KYC rejected.\n\nTransaction: ${tx.transactionHash}`);
        
        setTimeout(listPendingRequests, 1500);
    } catch (error) {
        console.error(error);
        showResult('pending', 'error', `❌ Error: ${error.message}`);
    }
}

// ===== CUSTOMER FUNCTIONS =====

// View my KYC requests
async function viewMyRequests() {
    showLoading('myRequestsLoading', true);

    try {
        const requests = await contract.methods.getCustomerRequests(currentAccount)
            .call();

        const requestsList = document.getElementById('myRequestsList');
        requestsList.innerHTML = '';

        if (requests.length === 0) {
            document.getElementById('noMyRequests').style.display = 'block';
            document.getElementById('myRequestsTable').style.display = 'none';
            showResult('myRequests', 'info', 'ℹ️ No KYC requests yet');
            return;
        }

        for (let requestId of requests) {
            const request = await contract.methods.getRequest(requestId).call();
            const bankInfo = await contract.methods.banks(request[1]).call();
            
            const customerAddr = request[0];
            const bankAddr = request[1];
            const status = request[2];
            
            let statusColor = 'gray';
            let actionBtn = '';

            if (status === 'PENDING') {
                statusColor = 'orange';
                actionBtn = `
                    <button onclick="acceptRequest('${bankAddr}')" style="padding: 5px 10px; font-size: 12px; background: #4caf50; margin-right: 5px;">Accept</button>
                    <button onclick="rejectRequest('${bankAddr}')" style="padding: 5px 10px; font-size: 12px; background: #f44336;">Reject</button>
                `;
            } else if (status === 'ACCEPTED') {
                statusColor = 'blue';
                actionBtn = `<span style="color: blue;">Ready to submit docs</span>`;
            } else if (status === 'SUBMITTED') {
                statusColor = 'purple';
                actionBtn = `<span style="color: purple;">Awaiting bank review</span>`;
            } else {
                statusColor = 'red';
                actionBtn = `<span style="color: red;">Rejected - can request new</span>`;
            }

            const row = `
                <tr>
                    <td>${bankAddr.slice(0, 10)}...</td>
                    <td><span style="color: ${statusColor}; font-weight: bold;">● ${status}</span></td>
                    <td>${actionBtn}</td>
                </tr>
            `;
            requestsList.innerHTML += row;
        }

        document.getElementById('myRequestsTable').style.display = 'table';
        document.getElementById('noMyRequests').style.display = 'none';
        showResult('myRequests', 'success', `✓ Found ${requests.length} request(s)`);
    } catch (error) {
        console.error(error);
        showResult('myRequests', 'error', `❌ Error: ${error.message}`);
    } finally {
        showLoading('myRequestsLoading', false);
    }
}

// Accept a KYC request
async function acceptRequest(bankAddress) {
    if (!confirm('Accept this KYC request from the bank?')) {
        return;
    }

    try {
        const tx = await contract.methods.acceptKYCRequest(bankAddress)
            .send({ from: currentAccount, gas: 300000 });

        showResult('myRequests', 'success',
            `✅ Request accepted! Now you can submit your KYC documents.\n\nTransaction: ${tx.transactionHash}`);
        
        setTimeout(viewMyRequests, 1500);
    } catch (error) {
        console.error(error);
        showResult('myRequests', 'error', `❌ Error: ${error.message}`);
    }
}

// Reject a KYC request
async function rejectRequest(bankAddress) {
    if (!confirm('Reject this KYC request?')) {
        return;
    }

    try {
        const tx = await contract.methods.rejectKYCRequest(bankAddress)
            .send({ from: currentAccount, gas: 300000 });

        showResult('myRequests', 'success',
            `✅ Request rejected.\n\nTransaction: ${tx.transactionHash}`);
        
        setTimeout(viewMyRequests, 1500);
    } catch (error) {
        console.error(error);
        showResult('myRequests', 'error', `❌ Error: ${error.message}`);
    }
}

// Submit KYC documents
async function submitKYCDocuments() {
    const bankAddress = document.getElementById('submitBankAddress').value.trim();
    const docData = document.getElementById('submitDocData').value.trim();

    if (!bankAddress || !docData) {
        showResult('submit', 'error', '❌ Please fill in all fields');
        return;
    }

    if (!web3.utils.isAddress(bankAddress)) {
        showResult('submit', 'error', '❌ Invalid bank address');
        return;
    }

    showLoading('submitLoading', true);

    try {
        const docHash = web3.utils.keccak256(web3.utils.utf8ToHex(docData));

        const tx = await contract.methods.submitKYC(bankAddress, docHash)
            .send({ from: currentAccount, gas: 300000 });

        document.getElementById('submitBankAddress').value = '';
        document.getElementById('submitDocData').value = '';

        showResult('submit', 'success',
            `✅ KYC documents submitted successfully!\n\nTransaction: ${tx.transactionHash}\n\nThe bank will review your submission.`);
        
        setTimeout(viewMyRequests, 1500);
    } catch (error) {
        console.error(error);
        showResult('submit', 'error', `❌ Error: ${error.message}`);
    } finally {
        showLoading('submitLoading', false);
    }
}

// ===== VIEW DATA FUNCTIONS =====

// Get customer data
async function getCustomerData() {
    const customerAddress = document.getElementById('searchCustomerAddress').value.trim();

    if (!customerAddress) {
        showResult('search', 'error', '❌ Please enter customer address');
        return;
    }

    if (!web3.utils.isAddress(customerAddress)) {
        showResult('search', 'error', '❌ Invalid Ethereum address');
        return;
    }

    showLoading('searchLoading', true);

    try {
        const result = await contract.methods.getCustomer(customerAddress)
            .call({ from: currentAccount });

        // Display results
        document.getElementById('dispCustomerAddress').textContent = customerAddress;
        document.getElementById('dispDocHash').textContent = result[0] === '0x0000000000000000000000000000000000000000000000000000000000000000' ? 'Not submitted' : result[0];
        document.getElementById('dispVerified').textContent = result[1] ? '✅ Verified' : '⏳ Not Verified';
        document.getElementById('dispVerifiedBy').textContent = result[2] === '0x0000000000000000000000000000000000000000' ? 'Unverified' : result[2];

        document.getElementById('customerDataDisplay').style.display = 'block';

        showResult('search', 'success', '✅ Customer data retrieved successfully');
    } catch (error) {
        console.error(error);
        document.getElementById('customerDataDisplay').style.display = 'none';
        showResult('search', 'error', `❌ Error: ${error.message}`);
    } finally {
        showLoading('searchLoading', false);
    }
}
