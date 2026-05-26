// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title SentimentOracle
 * @dev Autonomous Onchain Market Intelligence Oracle. Stores verified sentiments
 *      associated with specific content hashes. Event-driven and restricted to authorized agents.
 */
contract SentimentOracle is Ownable, Pausable {
    struct SentimentRecord {
        string asset;
        int8 sentiment;      // -1: Bearish, 0: Neutral, 1: Bullish
        uint256 confidence;  // 0-100 percentage
        uint256 timestamp;
        bool exists;
    }

    // Mapping from content hash to sentiment metadata
    mapping(bytes32 => SentimentRecord) public sentimentRecords;
    
    // Mapping of authorized oracle agent addresses
    mapping(address => bool) public authorizedAgents;

    // Events
    event AgentAuthorized(address indexed agent, bool status);
    
    event SentimentPublished(
        bytes32 indexed contentHash,
        string asset,
        int8 sentiment,      // -1: Bearish, 0: Neutral, 1: Bullish
        uint256 confidence,  // 0-100 percentage
        uint256 timestamp
    );

    constructor() Ownable(msg.sender) {
        authorizedAgents[msg.sender] = true;
        emit AgentAuthorized(msg.sender, true);
    }

    modifier onlyAgent() {
        require(authorizedAgents[msg.sender], "Caller is not an authorized agent");
        _;
    }

    /**
     * @dev Authorize or revoke an oracle agent's publishing privileges.
     * @param agent The agent address.
     * @param status True to authorize, false to revoke.
     */
    function setAgentAuthorization(address agent, bool status) external onlyOwner {
        authorizedAgents[agent] = status;
        emit AgentAuthorized(agent, status);
    }

    /**
     * @dev Publish a new market intelligence sentiment record.
     * @param contentHash Unique cryptographic identifier of the source metadata (IPFS/SHA-256).
     * @param asset The ticker of the asset (e.g. "BTC", "ETH").
     * @param sentiment The sentiment classification (-1: Bearish, 0: Neutral, 1: Bullish).
     * @param confidence The agent's confidence rating (0 to 100).
     */
    function publishSentiment(
        bytes32 contentHash,
        string calldata asset,
        int8 sentiment,
        uint256 confidence
    ) external onlyAgent whenNotPaused {
        require(sentiment >= -1 && sentiment <= 1, "Invalid sentiment value");
        require(confidence <= 100, "Confidence must be between 0 and 100");
        require(!sentimentRecords[contentHash].exists, "Sentiment already published for this content hash");

        sentimentRecords[contentHash] = SentimentRecord({
            asset: asset,
            sentiment: sentiment,
            confidence: confidence,
            timestamp: block.timestamp,
            exists: true
        });

        emit SentimentPublished(contentHash, asset, sentiment, confidence, block.timestamp);
    }

    /**
     * @dev Pause oracle publishing (emergency stop).
     */
    function pause() external onlyOwner {
        _pause();
    }

    /**
     * @dev Unpause oracle publishing.
     */
    function unpause() external onlyOwner {
        _unpause();
    }
}
