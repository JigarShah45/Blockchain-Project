const fs   = require('fs');
const path = require('path');
const solc = require('solc');

async function testCompilation() {
    try {
        console.log('Testing Solidity compilation...\n');
        
        const source = fs.readFileSync(
            path.join(__dirname, './contracts/SimpleTest.sol'), 'utf8'
        );

        console.log('Source code:');
        console.log(source);
        console.log('\n---\nCompiling...\n');
        
        const input = {
            language: 'Solidity',
            sources: { 'SimpleTest.sol': { content: source } },
            settings: { 
                optimizer: { enabled: false },
                outputSelection: { '*': { '*': ['abi', 'evm.bytecode'] } }
            }
        };
        
        const output = JSON.parse(solc.compile(JSON.stringify(input)));
        
        if (output.errors) {
            console.log('Errors:', output.errors);
        }
        
        console.log('Contracts:', Object.keys(output.contracts || {}));
        
        const contract = output.contracts?.['SimpleTest.sol']?.['SimpleTest'];
        if (!contract) {
            console.error('No contract found!');
            process.exit(1);
        }
        
        console.log('\nContract ABI:', JSON.stringify(contract.abi, null, 2));
        
        console.log('\nBytecode object keys:', Object.keys(contract.evm.bytecode));
        console.log('\nBytecode.object type:', typeof contract.evm.bytecode.object);
        console.log('Bytecode.object length:', contract.evm.bytecode.object.length);
        console.log('Bytecode.object start:', contract.evm.bytecode.object.slice(0, 50));
        
        console.log('\n✓ Bytecode extraction successful');
        console.log('Ready for deployment');
        
    } catch (error) {
        console.error('FAILED:', error.message);
        process.exit(1);
    }
}

testCompilation();

