const fs = require('fs');
const path = require('path');
const solc = require('solc');
const { Web3 } = require('web3');

const web3 = new Web3('http://127.0.0.1:8545');

async function deploy() {
    try {
        console.log('=== Deploying SimpleTest Contract ===\n');
        
        // Compile
        const source = fs.readFileSync(
            path.join(__dirname, './contracts/SimpleTest.sol'), 'utf8'
        );
        
        const input = {
            language: 'Solidity',
            sources: { 'SimpleTest.sol': { content: source } },
            settings: { 
                optimizer: { enabled: false },
                outputSelection: { '*': { '*': ['abi', 'evm.bytecode'] } }
            }
        };
        
        const output = JSON.parse(solc.compile(JSON.stringify(input)));
        const contract = output.contracts['SimpleTest.sol']['SimpleTest'];
        const abi = contract.abi;
        const bytecode = contract.evm.bytecode.object;
        
        console.log('✓ Compiled');
        console.log('  Bytecode size:', bytecode.length / 2, 'bytes\n');

        // Get accounts
        console.log('Connecting to Ganache...');
        const accounts = await web3.eth.getAccounts();
        const sender = accounts[0];
        console.log('✓ Using account:', sender);
        
        const balance = await web3.eth.getBalance(sender);
        console.log('✓ Balance:', web3.utils.fromWei(balance, 'ether'), 'ETH\n');

        // Deploy using web3.eth.Contract
        console.log('Deploying contract...');
        const contractClass = new web3.eth.Contract(abi);
        const deployment = contractClass.deploy({
            data: '0x' + bytecode
        });

        const gas = await deployment.estimateGas({ from: sender });
        console.log('Estimated gas:', gas.toString());

        const tx = await deployment.send({
            from: sender,
            gas: Math.ceil(parseInt(gas.toString()) * 1.2)
        });

        console.log('✓ Contract deployed!');
        console.log('  Address:', tx.options.address);
        console.log('  TX Hash:', tx.transactionHash, '\n');

        // Test the contract
        console.log('Testing getMessage()...');
        const message = await tx.methods.getMessage().call();
        console.log('✓ Result:', message);

        console.log('\n✓ SUCCESS - Deployment working!\n');
        
        // Save contract info
        fs.writeFileSync('contract-info.json', JSON.stringify({
            address: tx.options.address,
            abi: abi
        }, null, 2));
        
        console.log('Saved to contract-info.json');
        
    } catch (error) {
        console.error('\n✗ ERROR:', error.message);
        if (error.data) console.error('Data:', error.data);
        console.error('\nFull error:', error);
        process.exit(1);
    }
}

deploy();
