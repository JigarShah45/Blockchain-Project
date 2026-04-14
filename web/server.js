import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

// In-memory storage for users (in production, use a database)
const users = {}; // { username: { hash, salt, type: 'customer'|'bank', wallet, ...data } }

// Helper function to hash password
function hashPassword(password, salt = null) {
    if (!salt) salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
    return { hash, salt };
}

// Verify password
function verifyPassword(password, hash, salt) {
    const result = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
    return result === hash;
}

// Middleware
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// Session storage (in production, use sessions library)
const sessions = {};

function createSession(userId, type) {
    const sessionId = crypto.randomBytes(16).toString('hex');
    sessions[sessionId] = { userId, type, createdAt: Date.now() };
    return sessionId;
}

function getSession(sessionId) {
    return sessions[sessionId];
}

// ===== STATIC ROUTES =====

app.get('/customer', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'customer.html'));
});

app.get('/bank', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'bank.html'));
});

app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ===== API CONTRACT INFO =====

app.get('/api/contract-info', (req, res) => {
    try {
        const contractPath = path.join(__dirname, '..', 'contract-info.json');
        const contractInfo = JSON.parse(fs.readFileSync(contractPath, 'utf8'));
        res.json(contractInfo);
    } catch (error) {
        console.error('Contract info error:', error.message);
        res.status(404).json({ error: 'Contract info not found. Did you run deploy.js?' });
    }
});

// ===== CUSTOMER AUTHENTICATION =====

app.post('/api/customer/register', (req, res) => {
    const { username, password, firstName, lastName } = req.body;

    if (!username || !password || !firstName || !lastName) {
        return res.status(400).json({ error: 'All fields required' });
    }

    if (users[username]) {
        return res.status(400).json({ error: 'Username already taken' });
    }

    const { hash, salt } = hashPassword(password);
    users[username] = {
        type: 'customer',
        firstName,
        lastName,
        hash,
        salt,
        email: '',
        phone: '',
        address: '',
        registeredAt: new Date().toISOString()
    };

    const sessionId = createSession(username, 'customer');
    res.json({ success: true, sessionId, username });
});

app.post('/api/customer/login', (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ error: 'Username and password required' });
    }

    const user = users[username];
    if (!user || user.type !== 'customer') {
        return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (!verifyPassword(password, user.hash, user.salt)) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }

    const sessionId = createSession(username, 'customer');
    res.json({ success: true, sessionId, username });
});

app.get('/api/customer/profile', (req, res) => {
    const sessionId = req.headers['x-session-id'];
    const session = getSession(sessionId);

    if (!session || session.type !== 'customer') {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    const user = users[session.userId];
    res.json({
        username: session.userId,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email || '',
        phone: user.phone || '',
        address: user.address || '',
        registeredAt: user.registeredAt
    });
});

// ===== BANK AUTHENTICATION =====

app.post('/api/bank/register', (req, res) => {
    const { bankName, password, registrationNo } = req.body;

    if (!bankName || !password || !registrationNo) {
        return res.status(400).json({ error: 'All fields required' });
    }

    // Create unique username from registration no
    const username = `bank_${registrationNo}`;
    
    if (users[username]) {
        return res.status(400).json({ error: 'Bank already registered' });
    }

    const { hash, salt } = hashPassword(password);
    users[username] = {
        type: 'bank',
        bankName,
        registrationNo,
        hash,
        salt,
        kycCount: 0,
        registeredAt: new Date().toISOString()
    };

    const sessionId = createSession(username, 'bank');
    res.json({ success: true, sessionId, bankName, registrationNo });
});

app.post('/api/bank/login', (req, res) => {
    const { registrationNo, password } = req.body;

    if (!registrationNo || !password) {
        return res.status(400).json({ error: 'Registration number and password required' });
    }

    const username = `bank_${registrationNo}`;
    const user = users[username];

    if (!user || user.type !== 'bank') {
        return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (!verifyPassword(password, user.hash, user.salt)) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }

    const sessionId = createSession(username, 'bank');
    res.json({ success: true, sessionId, bankName: user.bankName, registrationNo: user.registrationNo });
});

app.get('/api/bank/profile', (req, res) => {
    const sessionId = req.headers['x-session-id'];
    const session = getSession(sessionId);

    if (!session || session.type !== 'bank') {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    const user = users[session.userId];
    res.json({
        bankName: user.bankName,
        registrationNo: user.registrationNo,
        kycCount: user.kycCount || 0,
        registeredAt: user.registeredAt
    });
});

// ===== KYC MANAGEMENT =====

// Add KYC details (bank admin)
app.post('/api/kyc/add', (req, res) => {
    const sessionId = req.headers['x-session-id'];
    const session = getSession(sessionId);

    if (!session || session.type !== 'bank') {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    const { customerUsername, firstName, middleName, lastName, dob, gender, mobileNo, address, occupation, income } = req.body;

    if (!customerUsername) {
        return res.status(400).json({ error: 'Customer username required' });
    }

    if (!users[customerUsername] || users[customerUsername].type !== 'customer') {
        return res.status(404).json({ error: 'Customer not found' });
    }

    // Store KYC details under bank's records
    const bankUsername = session.userId;
    if (!users[bankUsername].kycRecords) {
        users[bankUsername].kycRecords = {};
    }

    users[bankUsername].kycRecords[customerUsername] = {
        firstName,
        middleName,
        lastName,
        dob,
        gender,
        mobileNo,
        address,
        occupation,
        income,
        addedAt: new Date().toISOString(),
        status: 'PENDING'
    };

    res.json({ success: true, message: 'KYC details added' });
});

// Modify KYC details
app.put('/api/kyc/modify', (req, res) => {
    const sessionId = req.headers['x-session-id'];
    const session = getSession(sessionId);

    if (!session || session.type !== 'bank') {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    const { customerUsername, firstName, middleName, lastName, dob, gender, mobileNo, address, occupation, income } = req.body;

    const bankUsername = session.userId;
    if (!users[bankUsername].kycRecords || !users[bankUsername].kycRecords[customerUsername]) {
        return res.status(404).json({ error: 'KYC record not found' });
    }

    users[bankUsername].kycRecords[customerUsername] = {
        ...users[bankUsername].kycRecords[customerUsername],
        firstName,
        middleName,
        lastName,
        dob,
        gender,
        mobileNo,
        address,
        occupation,
        income,
        modifiedAt: new Date().toISOString()
    };

    res.json({ success: true, message: 'KYC details modified' });
});

// View KYC details (only if customer accepted)
app.get('/api/kyc/view/:customerUsername', (req, res) => {
    const sessionId = req.headers['x-session-id'];
    const session = getSession(sessionId);

    if (!session || session.type !== 'bank') {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    const { customerUsername } = req.params;
    const bankUsername = session.userId;

    if (!users[bankUsername].kycRecords || !users[bankUsername].kycRecords[customerUsername]) {
        return res.status(404).json({ error: 'KYC record not found' });
    }

    const kycRecord = users[bankUsername].kycRecords[customerUsername];

    // Check if customer has accepted the request (in real implementation, check blockchain)
    // For now, we'll return the data but mark access level
    res.json({
        ...kycRecord,
        accessLevel: 'FULL' // Would be 'DENIED' if not accepted
    });
});

// Get all KYC records for a bank
app.get('/api/kyc/records', (req, res) => {
    const sessionId = req.headers['x-session-id'];
    const session = getSession(sessionId);

    if (!session || session.type !== 'bank') {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    const bankUsername = session.userId;
    const records = users[bankUsername].kycRecords || {};

    res.json(records);
});

// ===== ERROR HANDLING =====

app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
});

app.listen(PORT, () => {
    console.log(`\n✓ KYC-Chain Web Interface running at http://localhost:${PORT}`);
    console.log('✓ Customer Portal: http://localhost:' + PORT + '/customer');
    console.log('✓ Bank Portal: http://localhost:' + PORT + '/bank');
    console.log('✓ Admin Portal: http://localhost:' + PORT + '/admin');
    console.log('✓ Make sure Ganache is running on http://127.0.0.1:8545\n');
});
