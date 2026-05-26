// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/SentimentOracle.sol";

contract SentimentOracleTest is Test {
    SentimentOracle public oracle;
    address public owner;
    address public agent;
    address public stranger;

    event AgentAuthorized(address indexed agent, bool status);
    event SentimentPublished(
        bytes32 indexed contentHash,
        string asset,
        int8 sentiment,
        uint256 confidence,
        uint256 timestamp
    );

    function setUp() public {
        owner = address(this);
        agent = address(0x1);
        stranger = address(0x2);

        oracle = new SentimentOracle();
        oracle.setAgentAuthorization(agent, true);
    }

    function testOwnerIsAuthorizedByDefault() public view {
        assertTrue(oracle.authorizedAgents(owner));
    }

    function testAgentIsAuthorized() public view {
        assertTrue(oracle.authorizedAgents(agent));
    }

    function testStrangerIsNotAuthorized() public view {
        assertFalse(oracle.authorizedAgents(stranger));
    }

    function testSetAgentAuthorization() public {
        vm.expectEmit(true, false, false, false);
        emit AgentAuthorized(stranger, true);
        oracle.setAgentAuthorization(stranger, true);
        assertTrue(oracle.authorizedAgents(stranger));

        vm.expectEmit(true, false, false, false);
        emit AgentAuthorized(stranger, false);
        oracle.setAgentAuthorization(stranger, false);
        assertFalse(oracle.authorizedAgents(stranger));
    }

    function testStrangerCannotAuthorizeAgent() public {
        vm.prank(stranger);
        vm.expectRevert(abi.encodeWithSignature("OwnableUnauthorizedAccount(address)", stranger));
        oracle.setAgentAuthorization(stranger, true);
    }

    function testPublishSentimentByAgent() public {
        bytes32 contentHash = keccak256("test article");
        string memory asset = "BTC";
        int8 sentiment = 1;
        uint256 confidence = 85;

        vm.prank(agent);
        vm.expectEmit(true, false, false, false);
        emit SentimentPublished(contentHash, asset, sentiment, confidence, block.timestamp);
        
        oracle.publishSentiment(contentHash, asset, sentiment, confidence);

        (string memory storedAsset, int8 storedSentiment, uint256 storedConfidence, uint256 storedTimestamp, bool storedExists) = oracle.sentimentRecords(contentHash);
        
        assertEq(storedAsset, asset);
        assertEq(storedSentiment, sentiment);
        assertEq(storedConfidence, confidence);
        assertEq(storedTimestamp, block.timestamp);
        assertTrue(storedExists);
    }

    function testStrangerCannotPublish() public {
        bytes32 contentHash = keccak256("test article");
        vm.prank(stranger);
        vm.expectRevert("Caller is not an authorized agent");
        oracle.publishSentiment(contentHash, "BTC", 1, 85);
    }

    function testCannotPublishTwiceForSameHash() public {
        bytes32 contentHash = keccak256("test article");
        
        vm.startPrank(agent);
        oracle.publishSentiment(contentHash, "BTC", 1, 85);
        
        vm.expectRevert("Sentiment already published for this content hash");
        oracle.publishSentiment(contentHash, "BTC", 1, 85);
        vm.stopPrank();
    }

    function testInvalidSentimentReverts() public {
        bytes32 contentHash = keccak256("test article");
        vm.startPrank(agent);
        
        vm.expectRevert("Invalid sentiment value");
        oracle.publishSentiment(contentHash, "BTC", 2, 85);

        vm.expectRevert("Invalid sentiment value");
        oracle.publishSentiment(contentHash, "BTC", -2, 85);
        vm.stopPrank();
    }

    function testInvalidConfidenceReverts() public {
        bytes32 contentHash = keccak256("test article");
        vm.startPrank(agent);
        
        vm.expectRevert("Confidence must be between 0 and 100");
        oracle.publishSentiment(contentHash, "BTC", 1, 101);
        vm.stopPrank();
    }

    function testPauseEmergencyStop() public {
        oracle.pause();
        assertTrue(oracle.paused());

        bytes32 contentHash = keccak256("test article");
        vm.prank(agent);
        vm.expectRevert(abi.encodeWithSignature("EnforcedPause()"));
        oracle.publishSentiment(contentHash, "BTC", 1, 85);

        oracle.unpause();
        assertFalse(oracle.paused());

        vm.prank(agent);
        oracle.publishSentiment(contentHash, "BTC", 1, 85);
    }

    function testStrangerCannotPause() public {
        vm.prank(stranger);
        vm.expectRevert(abi.encodeWithSignature("OwnableUnauthorizedAccount(address)", stranger));
        oracle.pause();
    }
}
