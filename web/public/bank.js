// Bank Portal JavaScript
let currentBankRegNo;
let currentBankName;
let currentSessionId;

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    checkLoggedIn();
});

// Check if user is logged in
function checkLoggedIn() {
    const sessionId = localStorage.getItem('bankSessionId');
    const regNo = localStorage.getItem('bankRegNo');
    const bankName = localStorage.getItem('bankName');

    if (sessionId && regNo && bankName) {
        currentSessionId = sessionId;
        currentBankRegNo = regNo;
        currentBankName = bankName;
        showDashboard();
    } else {
        showAuthentication();
    }
}

// Switch between login and register
function switchAuthTab(tab) {
    document.getElementById('loginForm').classList.toggle('active', tab === 'login');
    document.getElementById('registerForm').classList.toggle('active', tab === 'register');
    document.querySelectorAll('.auth-tabs button').forEach((btn, i) => {
        btn.classList.toggle('active', (i === 0 && tab === 'login') || (i === 1 && tab === 'register'));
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
    document.getElementById('welcomeText').textContent = `${currentBankName} (${currentBankRegNo})`;
    loadBankDetails();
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

// ===== AUTHENTICATION =====

async function bankRegister() {
    const bankName = document.getElementById('registerBankName').value.trim();
    const registrationNo = document.getElementById('registerRegNo').value.trim();
    const password = document.getElementById('registerPassword').value.trim();

    if (!bankName || !registrationNo || !password) {
        showResult('registerResult', 'error', '❌ Please fill in all fields');
        return;
    }

    showLoading('registerLoading', true);

    try {
        const response = await fetch('/api/bank/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ bankName, registrationNo, password })
        });

        const data = await response.json();

        if (!response.ok) {
            showResult('registerResult', 'error', `❌ ${data.error}`);
            return;
        }

        // Save session
        localStorage.setItem('bankSessionId', data.sessionId);
        localStorage.setItem('bankRegNo', data.registrationNo);
        localStorage.setItem('bankName', data.bankName);

        currentSessionId = data.sessionId;
        currentBankRegNo = data.registrationNo;
        currentBankName = data.bankName;

        showResult('registerResult', 'success', '✅ Bank registered successfully!');
        setTimeout(() => {
            document.getElementById('registerBankName').value = '';
            document.getElementById('registerRegNo').value = '';
            document.getElementById('registerPassword').value = '';
            showDashboard();
        }, 1500);
    } catch (error) {
        console.error(error);
        showResult('registerResult', 'error', `❌ Error: ${error.message}`);
    } finally {
        showLoading('registerLoading', false);
    }
}

async function bankLogin() {
    const registrationNo = document.getElementById('loginRegNo').value.trim();
    const password = document.getElementById('loginPassword').value.trim();

    if (!registrationNo || !password) {
        showResult('loginResult', 'error', '❌ Please enter registration number and password');
        return;
    }

    showLoading('loginLoading', true);

    try {
        const response = await fetch('/api/bank/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ registrationNo, password })
        });

        const data = await response.json();

        if (!response.ok) {
            showResult('loginResult', 'error', `❌ ${data.error}`);
            return;
        }

        // Save session
        localStorage.setItem('bankSessionId', data.sessionId);
        localStorage.setItem('bankRegNo', data.registrationNo);
        localStorage.setItem('bankName', data.bankName);

        currentSessionId = data.sessionId;
        currentBankRegNo = data.registrationNo;
        currentBankName = data.bankName;

        showResult('loginResult', 'success', '✅ Login successful!');
        setTimeout(() => {
            document.getElementById('loginRegNo').value = '';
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

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('bankSessionId');
        localStorage.removeItem('bankRegNo');
        localStorage.removeItem('bankName');
        currentSessionId = null;
        currentBankRegNo = null;
        currentBankName = null;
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

// ===== BANK DETAILS =====

async function loadBankDetails() {
    showLoading('detailsLoading', true);

    try {
        const response = await fetch('/api/bank/profile', {
            headers: { 'x-session-id': currentSessionId }
        });

        const data = await response.json();

        if (!response.ok) {
            showResult('detailsResult', 'error', `❌ ${data.error}`);
            return;
        }

        document.getElementById('dispBankName').textContent = data.bankName;
        document.getElementById('dispRegNo').textContent = data.registrationNo;
        document.getElementById('dispKycCount').textContent = data.kycCount;
        document.getElementById('kycCountStat').textContent = data.kycCount;
        document.getElementById('dispRegDate').textContent = new Date(data.registeredAt).toLocaleDateString();

        showResult('detailsResult', 'success', '✅ Details loaded');
    } catch (error) {
        console.error(error);
        showResult('detailsResult', 'error', `❌ Error: ${error.message}`);
    } finally {
        showLoading('detailsLoading', false);
    }
}

// ===== ADD KYC =====

async function addKYCDetails() {
    const customerUsername = document.getElementById('addCustomerUsername').value.trim();
    const firstName = document.getElementById('addFirstName').value.trim();
    const middleName = document.getElementById('addMiddleName').value.trim();
    const lastName = document.getElementById('addLastName').value.trim();
    const dob = document.getElementById('addDob').value;
    const gender = document.getElementById('addGender').value;
    const mobileNo = document.getElementById('addMobileNo').value.trim();
    const address = document.getElementById('addAddress').value.trim();
    const occupation = document.getElementById('addOccupation').value.trim();
    const income = document.getElementById('addIncome').value.trim();

    if (!customerUsername || !firstName || !lastName || !dob || !gender) {
        showResult('addResult', 'error', '❌ Please fill in all required fields');
        return;
    }

    showLoading('addLoading', true);

    try {
        const response = await fetch('/api/kyc/add', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-session-id': currentSessionId
            },
            body: JSON.stringify({
                customerUsername,
                firstName,
                middleName,
                lastName,
                dob,
                gender,
                mobileNo,
                address,
                occupation,
                income
            })
        });

        const data = await response.json();

        if (!response.ok) {
            showResult('addResult', 'error', `❌ ${data.error}`);
            return;
        }

        showResult('addResult', 'success', '✅ KYC details added successfully!');

        // Clear form
        document.getElementById('addCustomerUsername').value = '';
        document.getElementById('addFirstName').value = '';
        document.getElementById('addMiddleName').value = '';
        document.getElementById('addLastName').value = '';
        document.getElementById('addDob').value = '';
        document.getElementById('addGender').value = '';
        document.getElementById('addMobileNo').value = '';
        document.getElementById('addOccupation').value = '';
        document.getElementById('addAddress').value = '';
        document.getElementById('addIncome').value = '';

        setTimeout(() => showTab('view-kyc'), 1500);
    } catch (error) {
        console.error(error);
        showResult('addResult', 'error', `❌ Error: ${error.message}`);
    } finally {
        showLoading('addLoading', false);
    }
}

// ===== VIEW KYC =====

async function loadKYCRecords() {
    showLoading('viewLoading', true);

    try {
        const response = await fetch('/api/kyc/records', {
            headers: { 'x-session-id': currentSessionId }
        });

        const data = await response.json();

        if (!response.ok) {
            showResult('viewResult', 'error', `❌ ${data.error}`);
            return;
        }

        const container = document.getElementById('kycRecordsContainer');
        const records = data;

        if (Object.keys(records).length === 0) {
            container.innerHTML = '<div class="no-data">No KYC records yet</div>';
            showResult('viewResult', 'info', 'ℹ️ No KYC records found');
            return;
        }

        let html = '<table><thead><tr><th>Customer</th><th>First Name</th><th>Mobile</th><th>Status</th><th>Action</th></tr></thead><tbody>';

        for (let [customerUsername, record] of Object.entries(records)) {
            const status = record.status || 'PENDING';
            const statusColor = status === 'VERIFIED' ? '#4caf50' : '#ff9800';

            html += `
                <tr>
                    <td><strong>${customerUsername}</strong></td>
                    <td>${record.firstName}</td>
                    <td>${record.mobileNo || '-'}</td>
                    <td><span style="color: ${statusColor}; font-weight: bold;">● ${status}</span></td>
                    <td>
                        <button onclick="viewFull('${customerUsername}')" style="width: auto; padding: 5px 10px; font-size: 12px;">View</button>
                    </td>
                </tr>
            `;
        }

        html += '</tbody></table>';
        container.innerHTML = html;

        showResult('viewResult', 'success', `✓ Found ${Object.keys(records).length} record(s)`);
    } catch (error) {
        console.error(error);
        showResult('viewResult', 'error', `❌ Error: ${error.message}`);
    } finally {
        showLoading('viewLoading', false);
    }
}

function viewFull(customerUsername) {
    alert(`Full details for ${customerUsername}:\n\n(In production, this would show a detailed view)\n\nNote: Details are only visible to customer and bank after customer accepts the KYC request.`);
}

// ===== MODIFY KYC =====

async function loadKYCForModify() {
    const customerUsername = document.getElementById('modifyCustomerUsername').value.trim();

    if (!customerUsername) {
        showResult('modifyResult', 'error', '❌ Please enter customer username');
        return;
    }

    showLoading('modifyLoading', true);

    try {
        const response = await fetch(`/api/kyc/view/${customerUsername}`, {
            headers: { 'x-session-id': currentSessionId }
        });

        const data = await response.json();

        if (!response.ok) {
            showResult('modifyResult', 'error', `❌ ${data.error}`);
            return;
        }

        if (data.accessLevel !== 'FULL') {
            showResult('modifyResult', 'info', 'ℹ️ Customer has not accepted your KYC request yet');
            document.getElementById('modifyFormContainer').style.display = 'none';
            return;
        }

        // Populate form
        document.getElementById('modifyFirstName').value = data.firstName;
        document.getElementById('modifyMiddleName').value = data.middleName;
        document.getElementById('modifyLastName').value = data.lastName;
        document.getElementById('modifyDob').value = data.dateOfBirth;
        document.getElementById('modifyGender').value = data.gender;
        document.getElementById('modifyMobileNo').value = data.mobileNo;
        document.getElementById('modifyOccupation').value = data.occupation;
        document.getElementById('modifyAddress').value = data.address;
        document.getElementById('modifyIncome').value = data.income;

        document.getElementById('modifyFormContainer').style.display = 'block';
        showResult('modifyResult', 'success', '✅ Record loaded');
    } catch (error) {
        console.error(error);
        showResult('modifyResult', 'error', `❌ Error: ${error.message}`);
    } finally {
        showLoading('modifyLoading', false);
    }
}

async function modifyKYCDetails() {
    const customerUsername = document.getElementById('modifyCustomerUsername').value.trim();
    const firstName = document.getElementById('modifyFirstName').value.trim();
    const middleName = document.getElementById('modifyMiddleName').value.trim();
    const lastName = document.getElementById('modifyLastName').value.trim();
    const dob = document.getElementById('modifyDob').value;
    const gender = document.getElementById('modifyGender').value;
    const mobileNo = document.getElementById('modifyMobileNo').value.trim();
    const address = document.getElementById('modifyAddress').value.trim();
    const occupation = document.getElementById('modifyOccupation').value.trim();
    const income = document.getElementById('modifyIncome').value.trim();

    showLoading('modifyLoading', true);

    try {
        // First, get the customer address
        // In a real implementation, you'd have the address from the blockchain
        const response = await fetch('/api/kyc/modify', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'x-session-id': currentSessionId
            },
            body: JSON.stringify({
                customerUsername,
                firstName,
                middleName,
                lastName,
                dob,
                gender,
                mobileNo,
                address,
                occupation,
                income
            })
        });

        const data = await response.json();

        if (!response.ok) {
            showResult('modifyResult', 'error', `❌ ${data.error}`);
            return;
        }

        showResult('modifyResult', 'success', '✅ KYC details modified successfully!');

        setTimeout(() => {
            document.getElementById('modifyCustomerUsername').value = '';
            document.getElementById('modifyFormContainer').style.display = 'none';
            showTab('view-kyc');
        }, 1500);
    } catch (error) {
        console.error(error);
        showResult('modifyResult', 'error', `❌ Error: ${error.message}`);
    } finally {
        showLoading('modifyLoading', false);
    }
}
