const fs = require('fs');
const path = require('path');
const solc = require('solc');
const { Web3 } = require('web3');

const web3 = new Web3('http://127.0.0.1:8545');

async function deploy() {
    try {
        console.log('=== Testing Counter Contract (No Strings) ===\n');
        
        // Compile
        const source = fs.readFileSync(
            path.join(__dirname, './contracts/Counter.sol'), 'utf8'
        );
        
        const input = {
            language: 'Solidity',
            sources: { 'Counter.sol': { content: source } },
            settings: { 
                optimizer: { enabled: false },
                outputSelection: { '*': { '*': ['abi', 'evm.bytecode'] } }
            }
        };
        
        const output = JSON.parse(solc.compile(JSON.stringify(input)));
        const contract = output.contracts['Counter.sol']['Counter'];
        const abi = contract.abi;
        const bytecode = contract.evm.bytecode.object;
        
        console.log('✓ Compiled Counter');
        console.log('  Bytecode size:', bytecode.length / 2, 'bytes\n');

        // Get accounts
        const accounts = await web3.eth.getAccounts();
        const sender = accounts[0];
        console.log('Using account:', sender);
        
        // Deploy
        console.log('\nDeploying Counter...');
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

        console.log('✓ Deployed at:', tx.options.address);

        // Test
        console.log('\nTesting getCount()...');
        const count = await tx.methods.getCount().call();
        console.log('Initial count:', count.toString());

        console.log('\nCalling increment()...');
        await tx.methods.increment().send({ from: sender, gas: 100000 });
        
        const newCount = await tx.methods.getCount().call();
        console.log('New count:', newCount.toString());

        if (newCount.toString() === '1') {
            console.log('\n✓✓✓ SUCCESS - Contract works! ✓✓✓');
            console.log('Issue is with STRING handling in solc 0.8.34');
        }
        
    } catch (error) {
        console.error('\n✗ ERROR:', error.message);
        process.exit(1);
    }
}

deploy();
