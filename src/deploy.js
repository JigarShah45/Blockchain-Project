const fs   = require('fs');
const path = require('path');
const solc = require('solc');
const { Web3 } = require('web3');

const web3 = new Web3('http://127.0.0.1:8545');

async function deploy() {
    try {
        const source = fs.readFileSync(
            path.join(__dirname, '../contracts/KYC.sol'), 'utf8'
        );

        console.log('Compiling contract...');
        
        // Compile with minimal settings
        const input = {
            language: 'Solidity',
            sources: { 'KYC.sol': { content: source } },
            settings: { 
                optimizer: { enabled: false },
                outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } }
            }
        };
        
        const output = JSON.parse(solc.compile(JSON.stringify(input)));
        
        // Check for compilation errors
        if (output.errors && output.errors.length > 0) {
            output.errors.forEach(e => {
                if (e.severity === 'error') {
                    console.error('Compilation ERROR:', e.message);
                }
            });
        }
        
        const contract = output.contracts?.['KYC.sol']?.['KYC'];
        if (!contract) {
            console.error('Contract not found. Available:', Object.keys(output.contracts || {}));
            throw new Error('Contract not found in compilation output');
        }
        
        const abi      = contract.abi;
        const bytecode = contract.evm.bytecode.object;
        
        console.log('✓ Compiled successfully');
        console.log('  Bytecode size:', bytecode.length / 2, 'bytes');
        console.log('  ABI entries:', abi.length);

        // Deploy
        console.log('\nDeploying to http://127.0.0.1:8545...');
        const accounts = await web3.eth.getAccounts();
        console.log('Account:', accounts[0]);
        
        const contractClass = new web3.eth.Contract(abi);
        const deployment = contractClass.deploy({ data: '0x' + bytecode });
        
        const gas = await deployment.estimateGas({ from: accounts[0] });
        console.log('Estimated gas:', gas.toString());

        const deployed = await deployment.send({ 
            from: accounts[0], 
            gas: Math.ceil(parseInt(gas.toString()) * 1.2)
        });

        console.log('\n✓ SUCCESS! Contract deployed');
        console.log('  Address:', deployed.options.address);

        // Save contract info
        fs.writeFileSync('contract-info.json', JSON.stringify({
            address: deployed.options.address,
            abi: abi
        }, null, 2));
        
        console.log('\n✓ Saved to contract-info.json');
        
    } catch (error) {
        console.error('\n✗ FAILED:');
        console.error(error.message);
        process.exit(1);
    }
}

deploy();