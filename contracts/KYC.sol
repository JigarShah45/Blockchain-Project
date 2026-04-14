// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract KYC {
    address admin;

    enum RequestStatus { PENDING, ACCEPTED, REJECTED, SUBMITTED, VERIFIED }

    struct KYCRequest {
        address customer;
        address bank;
        RequestStatus status;
        uint256 timestamp;
    }

    // Core mappings
    mapping(address => bool) public isCustomer;
    mapping(address => bool) public isBank;
    mapping(string => address) public customerByUsername;
    mapping(string => address) public bankByRegNo;
    
    // KYC Request tracking
    mapping(bytes32 => KYCRequest) public requests; // keccak256(customer, bank) => request
    mapping(address => bytes32[]) public customerRequests; // customer => list of request IDs
    
    // Verification status
    mapping(address => bool) public verified;
    mapping(address => address) public verifiedByBank;
    
    // Bank stats
    mapping(address => uint256) public bankKycCount;

    event CustomerRegistered(address indexed customer, string username);
    event BankRegistered(address indexed bank, string regNo);
    event KYCRequested(address indexed customer, address indexed bank);
    event KYCAccepted(address indexed customer, address indexed bank);
    event KYCRejected(address indexed customer, address indexed bank);
    event KYCSubmitted(address indexed customer, address indexed bank);
    event KYCVerified(address indexed customer, address indexed bank);

    modifier onlyAdmin() {
        require(msg.sender == admin, "Admin only");
        _;
    }

    modifier onlyBank() {
        require(isBank[msg.sender], "Bank only");
        _;
    }

    constructor() {
        admin = msg.sender;
    }

    // ===== REGISTRATION =====

    function registerCustomer(string memory _username) public {
        require(!isCustomer[msg.sender], "Already registered");
        require(customerByUsername[_username] == address(0), "Username taken");
        
        isCustomer[msg.sender] = true;
        customerByUsername[_username] = msg.sender;
        
        emit CustomerRegistered(msg.sender, _username);
    }

    function registerBank(string memory _regNo) public {
        require(!isBank[msg.sender], "Already registered");
        require(bankByRegNo[_regNo] == address(0), "RegNo taken");
        
        isBank[msg.sender] = true;
        bankByRegNo[_regNo] = msg.sender;
        
        emit BankRegistered(msg.sender, _regNo);
    }

    // ===== KYC REQUEST WORKFLOW =====

    function requestKYC(address _customer) public onlyBank {
        require(isCustomer[_customer], "Customer not found");
        
        bytes32 requestId = keccak256(abi.encodePacked(_customer, msg.sender));
        require(requests[requestId].customer == address(0), "Request exists");

        requests[requestId] = KYCRequest(
            _customer,
            msg.sender,
            RequestStatus.PENDING,
            block.timestamp
        );

        customerRequests[_customer].push(requestId);
        emit KYCRequested(_customer, msg.sender);
    }

    function acceptRequest(address _bank) public {
        require(isBank[_bank], "Bank not found");
        
        bytes32 requestId = keccak256(abi.encodePacked(msg.sender, _bank));
        KYCRequest storage req = requests[requestId];
        require(req.customer == msg.sender, "Request not found");
        require(req.status == RequestStatus.PENDING, "Invalid status");

        req.status = RequestStatus.ACCEPTED;
        emit KYCAccepted(msg.sender, _bank);
    }

    function rejectRequest(address _bank) public {
        require(isBank[_bank], "Bank not found");
        
        bytes32 requestId = keccak256(abi.encodePacked(msg.sender, _bank));
        KYCRequest storage req = requests[requestId];
        require(req.customer == msg.sender, "Request not found");
        require(req.status == RequestStatus.PENDING, "Invalid status");

        req.status = RequestStatus.REJECTED;
        emit KYCRejected(msg.sender, _bank);
    }

    function submitKYC(address _bank) public {
        require(isBank[_bank], "Bank not found");
        
        bytes32 requestId = keccak256(abi.encodePacked(msg.sender, _bank));
        KYCRequest storage req = requests[requestId];
        require(req.customer == msg.sender, "Request not found");
        require(req.status == RequestStatus.ACCEPTED, "Not accepted");

        req.status = RequestStatus.SUBMITTED;
        emit KYCSubmitted(msg.sender, _bank);
    }

    function verifyKYC(address _customer) public onlyBank {
        bytes32 requestId = keccak256(abi.encodePacked(_customer, msg.sender));
        KYCRequest storage req = requests[requestId];
        require(req.customer == _customer, "Request not found");
        require(req.status == RequestStatus.SUBMITTED, "Not submitted");

        req.status = RequestStatus.VERIFIED;
        verified[_customer] = true;
        verifiedByBank[_customer] = msg.sender;
        bankKycCount[msg.sender]++;

        emit KYCVerified(_customer, msg.sender);
    }

    // ===== VIEW FUNCTIONS =====

    function getRequest(bytes32 _requestId) 
        public view returns (address customer, address bank, uint8 status, uint256 timestamp) 
    {
        KYCRequest memory req = requests[_requestId];
        return (req.customer, req.bank, uint8(req.status), req.timestamp);
    }

    function getCustomerRequests(address _customer) 
        public view returns (bytes32[] memory) 
    {
        return customerRequests[_customer];
    }

    function isVerified(address _customer) public view returns (bool) {
        return verified[_customer];
    }

    function getVerifier(address _customer) public view returns (address) {
        return verifiedByBank[_customer];
    }

    function getKYCCount(address _bank) public view returns (uint256) {
        return bankKycCount[_bank];
    }

    function getCustomerByUsername(string memory _username) public view returns (address) {
        return customerByUsername[_username];
    }

    function getBankByRegNo(string memory _regNo) public view returns (address) {
        return bankByRegNo[_regNo];
    }
}