// Customer Portal JavaScript
let web3;
let contract;
let currentUsername;
let currentSessionId;
let contractAddress;
let contractABI;

// Initialize on page load
document.addEventListener('DOMContentLoaded', async () => {
    await initWeb3();
    checkLoggedIn();
});

// Initialize Web3
async function initWeb3() {
    try {
        const response = await fetch('/api/contract-info');
        const data = await response.json();
        contractAddress = data.address;
        contractABI = data.abi;

        web3 = new Web3('http://127.0.0.1:8545');
        contract = new web3.eth.Contract(contractABI, contractAddress);
    } catch (error) {
        console.error('Web3 initialization error:', error);
    }
}

// Check if user is logged in
function checkLoggedIn() {
    const sessionId = localStorage.getItem('customerSessionId');
    const username = localStorage.getItem('customerUsername');

    if (sessionId && username) {
        currentSessionId = sessionId;
        currentUsername = username;
        showDashboard();
    } else {
        showAuthentication();
    }
}

// Switch between login and signup
function switchAuthTab(tab) {
    document.getElementById('loginForm').classList.toggle('active', tab === 'login');
    document.getElementById('signupForm').classList.toggle('active', tab === 'signup');
    document.querySelectorAll('.auth-tabs button').forEach((btn, i) => {
        btn.classList.toggle('active', (i === 0 && tab === 'login') || (i === 1 && tab === 'signup'));
    });
}

// Show/hide sections
function showAuthentication() {
    document.getElementById('authSection').style.display = 'block';
    document.getElementById('dashboardSection').classList.remove('active');
}

function showDashboard() {
    document.getElementById('authSection').style.display = 'none';
    document.getElementById('dashboardSection').classList.add('active');
    document.getElementById('welcomeText').textContent = `Welcome, ${currentUsername}!`;
    loadKYCDetails();
}

// Show result message
function showResult(elementId, type, message) {
    const resultElement = document.getElementById(elementId);
    resultElement.textContent = message;
    resultElement.className = `result ${type}`;
}

// Show loading
function showLoading(elementId, show = true) {
    const loading = document.getElementById(elementId);
    if (show) {
        loading.classList.add('show');
    } else {
        loading.classList.remove('show');
    }
}

// ===== AUTHENTICATION FUNCTIONS =====

// Customer Signup
async function customerSignup() {
    const username = document.getElementById('signupUsername').value.trim();
    const firstName = document.getElementById('signupFirstName').value.trim();
    const lastName = document.getElementById('signupLastName').value.trim();
    const password = document.getElementById('signupPassword').value.trim();

    if (!username || !firstName || !lastName || !password) {
        showResult('signupResult', 'error', '❌ Please fill in all fields');
        return;
    }

    showLoading('signupLoading', true);

    try {
        const response = await fetch('/api/customer/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password, firstName, lastName })
        });

        const data = await response.json();

        if (!response.ok) {
            showResult('signupResult', 'error', `❌ ${data.error}`);
            return;
        }

        // Save session
        localStorage.setItem('customerSessionId', data.sessionId);
        localStorage.setItem('customerUsername', data.username);
        currentSessionId = data.sessionId;
        currentUsername = data.username;

        showResult('signupResult', 'success', '✅ Account created successfully!');
        
        setTimeout(() => {
            document.getElementById('signupUsername').value = '';
            document.getElementById('signupFirstName').value = '';
            document.getElementById('signupLastName').value = '';
            document.getElementById('signupPassword').value = '';
            showDashboard();
        }, 1500);
    } catch (error) {
        console.error(error);
        showResult('signupResult', 'error', `❌ Error: ${error.message}`);
    } finally {
        showLoading('signupLoading', false);
    }
}

// Customer Login
async function customerLogin() {
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value.trim();

    if (!username || !password) {
        showResult('loginResult', 'error', '❌ Please enter username and password');
        return;
    }

    showLoading('loginLoading', true);

    try {
        const response = await fetch('/api/customer/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (!response.ok) {
            showResult('loginResult', 'error', `❌ ${data.error}`);
            return;
        }

        // Save session
        localStorage.setItem('customerSessionId', data.sessionId);
        localStorage.setItem('customerUsername', data.username);
        currentSessionId = data.sessionId;
        currentUsername = data.username;

        showResult('loginResult', 'success', '✅ Login successful!');
        
        setTimeout(() => {
            document.getElementById('loginUsername').value = '';
            document.getElementById('loginPassword').value = '';
            showDashboard();
        }, 1500);
    } catch (error) {
        console.error(error);
        showResult('loginResult', 'error', `❌ Error: ${error.message}`);
    } finally {
        showLoading('loginLoading', false);
    }
}

// Logout
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('customerSessionId');
        localStorage.removeItem('customerUsername');
        currentSessionId = null;
        currentUsername = null;
        showAuthentication();
    }
}

// ===== TAB SWITCHING =====

function showTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });

    // Remove active from all buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    // Show selected tab
    document.getElementById(tabName).classList.add('active');
    event.target.classList.add('active');
}

// ===== KYC DETAILS =====

async function loadKYCDetails() {
    showLoading('kycLoading', true);

    try {
        const response = await fetch('/api/customer/profile', {
            headers: { 'x-session-id': currentSessionId }
        });

        const data = await response.json();

        if (!response.ok) {
            showResult('kycResult', 'error', `❌ ${data.error}`);
            return;
        }

        document.getElementById('dispFirstName').textContent = data.firstName;
        document.getElementById('dispLastName').textContent = data.lastName;
        document.getElementById('dispEmail').textContent = data.email || '-';
        document.getElementById('dispPhone').textContent = data.phone || '-';
        document.getElementById('dispAddress').textContent = data.address || '-';
        document.getElementById('dispRegDate').textContent = new Date(data.registeredAt).toLocaleDateString();

        showResult('kycResult', 'success', '✅ Details loaded');
    } catch (error) {
        console.error(error);
        showResult('kycResult', 'error', `❌ Error: ${error.message}`);
    } finally {
        showLoading('kycLoading', false);
    }
}

// ===== VIEW REQUESTS =====

async function loadMyRequests() {
    showLoading('requestsLoading', true);

    try {
        // Get customer address from username via smart contract
        const customerAddress = await contract.methods.getCustomerByUsername(currentUsername).call();

        if (customerAddress === '0x0000000000000000000000000000000000000000') {
            showResult('requestsResult', 'info', 'ℹ️ Not registered on blockchain yet');
            document.getElementById('requestsContainer').innerHTML = '<div class="no-data">No requests yet</div>';
            return;
        }

        const requests = await contract.methods.getCustomerRequests(customerAddress).call();

        const container = document.getElementById('requestsContainer');
        container.innerHTML = '';

        if (requests.length === 0) {
            container.innerHTML = '<div class="no-data">No KYC requests yet</div>';
            showResult('requestsResult', 'info', 'ℹ️ No requests received');
            return;
        }

        for (let requestId of requests) {
            const request = await contract.methods.getRequest(requestId).call();
            const bankAddr = request[1];

            let statusClass = 'status-pending';
            let actions = '';

            if (request[2] === 'PENDING') {
                statusClass = 'status-pending';
                actions = `
                    <button onclick="acceptRequest('${bankAddr}')" style="background: #4caf50;">Accept</button>
                    <button onclick="rejectRequest('${bankAddr}')" style="background: #f44336;">Reject</button>
                `;
            } else if (request[2] === 'ACCEPTED') {
                statusClass = 'status-accepted';
                actions = `
                    <button onclick="submitDocuments('${bankAddr}')" style="background: #2196f3;">Submit Documents</button>
                `;
            } else if (request[2] === 'SUBMITTED') {
                statusClass = 'status-submitted';
                actions = '<span style="color: #666; font-weight: bold;">⏳ Awaiting bank review</span>';
            } else if (request[2] === 'VERIFIED') {
                statusClass = 'status-verified';
                actions = '<span style="color: #0f5132; font-weight: bold;">✅ Verified by bank</span>';
            } else {
                statusClass = 'status-pending';
                actions = '<span style="color: #721c24; font-weight: bold;">❌ Request Rejected</span>';
            }

            const card = `
                <div class="request-card">
                    <p><strong>Bank Address:</strong> ${bankAddr.slice(0, 10)}...</p>
                    <div class="request-status ${statusClass}">● ${request[2]}</div>
                    <div class="request-actions">${actions}</div>
                </div>
            `;

            container.innerHTML += card;
        }

        showResult('requestsResult', 'success', `✓ Found ${requests.length} request(s)`);
    } catch (error) {
        console.error(error);
        document.getElementById('requestsContainer').innerHTML = '<div class="no-data">Error loading requests</div>';
        showResult('requestsResult', 'error', `❌ Error: ${error.message}`);
    } finally {
        showLoading('requestsLoading', false);
    }
}

// Accept KYC request
async function acceptRequest(bankAddress) {
    if (!confirm('Accept this KYC request?')) return;

    try {
        const tx = await contract.methods.acceptKYCRequest(bankAddress)
            .send({ from: (await web3.eth.getAccounts())[0], gas: 300000 });

        showResult('requestsResult', 'success', '✅ Request accepted!');
        setTimeout(loadMyRequests, 1500);
    } catch (error) {
        console.error(error);
        showResult('requestsResult', 'error', `❌ Error: ${error.message}`);
    }
}

// Reject KYC request
async function rejectRequest(bankAddress) {
    if (!confirm('Reject this KYC request?')) return;

    try {
        const tx = await contract.methods.rejectKYCRequest(bankAddress)
            .send({ from: (await web3.eth.getAccounts())[0], gas: 300000 });

        showResult('requestsResult', 'success', '✅ Request rejected');
        setTimeout(loadMyRequests, 1500);
    } catch (error) {
        console.error(error);
        showResult('requestsResult', 'error', `❌ Error: ${error.message}`);
    }
}

// Submit documents
async function submitDocuments(bankAddress) {
    const docData = prompt('Enter your KYC document hash or data:');
    if (!docData) return;

    try {
        const docHash = web3.utils.keccak256(web3.utils.utf8ToHex(docData));
        const tx = await contract.methods.submitKYC(bankAddress, docHash)
            .send({ from: (await web3.eth.getAccounts())[0], gas: 300000 });

        showResult('requestsResult', 'success', '✅ Documents submitted!');
        setTimeout(loadMyRequests, 1500);
    } catch (error) {
        console.error(error);
        showResult('requestsResult', 'error', `❌ Error: ${error.message}`);
    }
}
