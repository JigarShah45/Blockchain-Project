const { Web3 } = require('web3');
const info = require('../contract-info.json');

const web3      = new Web3('http://127.0.0.1:8545');
const contract  = new web3.eth.Contract(info.abi, info.address);

function stringToBytes32(str) {
    return web3.utils.keccak256(web3.utils.utf8ToHex(str));
}

async function demo() {
    try {
        const accounts = await web3.eth.getAccounts();
        const admin    = accounts[0];
        const bankAddr = accounts[1];

        console.log('\n=== KYC Chain Demo (bytes32 version) ===');
        console.log('Admin address:', admin);
        console.log('Bank address:', bankAddr);

        // Step 1: Register a bank
        console.log('\n[Step 1] Registering bank...');
        const bankNameHash = stringToBytes32('HDFC Bank');
        const tx1 = await contract.methods.addBank(bankNameHash, bankAddr)
            .send({ from: admin, gas: 300000 });
        console.log('✓ Bank registered', 'TX:', tx1.transactionHash.slice(0, 10) + '...');

        // Step 1b: Check bank registration
        await new Promise(resolve => setTimeout(resolve, 300));
        
        console.log('\n[Step 1b] Checking bank registration...');
        const bankInfo = await contract.methods.banks(bankAddr).call();
        console.log('✓ Bank found:');
        console.log('  - Name Hash:', bankInfo.nameHash);
        console.log('  - Is Allowed:', bankInfo.isAllowed);
        console.log('  - KYC Count:', bankInfo.kycCount.toString());
        console.log('  - Upvotes:', bankInfo.upvotes.toString());

        // Step 2: Bank adds a customer
        console.log('\n[Step 2] Adding customer...');
        const customerName = 'Alice';
        const customerHash = stringToBytes32(customerName);
        const docHash = web3.utils.keccak256(web3.utils.utf8ToHex('customer-kyc-documents-12345'));
        
        console.log('  Customer name:', customerName);
        console.log('  Customer hash:', customerHash);
        console.log('  Document hash:', docHash);
        
        const tx2 = await contract.methods.addCustomer(customerHash, docHash)
            .send({ from: bankAddr, gas: 300000 });
        console.log('✓ Customer added', 'TX:', tx2.transactionHash.slice(0, 10) + '...');

        // Step 3: Bank verifies the customer
        console.log('\n[Step 3] Verifying customer...');
        const tx3 = await contract.methods.verifyCustomer(customerHash)
            .send({ from: bankAddr, gas: 300000 });
        console.log('✓ Customer verified', 'TX:', tx3.transactionHash.slice(0, 10) + '...');

        // Step 4: Read back the customer record
        console.log('\n[Step 4] Retrieving customer data...');
        const result = await contract.methods.getCustomer(customerHash)
            .call({ from: bankAddr });
        console.log('✓ Customer data:');
        console.log('  - Data Hash:', result[0]);
        console.log('  - Is Verified:', result[1]);
        console.log('  - Verified By:', result[2]);

        // Step 5: Upvote the bank
        console.log('\n[Step 5] Upvoting bank...');
        const tx5 = await contract.methods.upvoteBank(bankAddr)
            .send({ from: bankAddr, gas: 300000 });
        console.log('✓ Bank upvoted', 'TX:', tx5.transactionHash.slice(0, 10) + '...');

        // Step 6: Verify upvote
        console.log('\n[Step 6] Checking final bank state...');
        const finalBankInfo = await contract.methods.banks(bankAddr).call();
        console.log('✓ Final bank state:');
        console.log('  - KYC Count:', finalBankInfo.kycCount.toString());
        console.log('  - Upvotes:', finalBankInfo.upvotes.toString());

        console.log('\n=== Demo Completed Successfully ===\n');

    } catch (error) {
        console.error('\n✗ Error occurred:');
        console.error('Message:', error.message);
        if (error.receipt) {
            console.error('Status:', error.receipt.status === 0n ? 'Reverted' : 'Failed');
        }
    }
}

demo();
