// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import { FHE, euint64, externalEuint64 } from "@fhevm/solidity/lib/FHE.sol";
import { ZamaEthereumConfig } from "@fhevm/solidity/config/ZamaConfig.sol";

/**
 * @title CycloneOddsArena (UFC edition)
 * @notice Manages UFC-style betting cards with encrypted weight tracking using Zama SDK 0.9.1.
 */
contract CycloneOddsArena is ZamaEthereumConfig {
    struct MarketOutcome {
        string label;            // e.g. "Zhang Weili", "Shevchenko", "KO/TKO"
        euint64 exposure;        // encrypted confidence weight aggregate
        uint256 picks;           // number of bettors on this outcome
        uint256 totalStake;      // raw ETH stake for payouts
    }

    struct Market {
        string marketId;         // e.g. "moneyline", "method"
        string description;      // longer copy for UI
        uint256 minBet;          // minimum ETH bet
        uint256 pool;            // total ETH collected (pre-house take)
        uint256 distributablePool; // pool remaining for winners after fees
        MarketOutcome[] outcomes;
        bool settled;
        bool pushAll;            // true when no winning wagers
        uint8 winningOutcome;    // index of winning outcome
        uint256 winnerCount;     // number of winning bettors
        uint256 winnerStake;     // total stake of winning bettors
    }

    struct Fight {
        bool exists;
        string fightId;
        string fighterA;
        string fighterB;
        string fighterAImg;
        string fighterBImg;
        string weightClass;
        uint256 lockTime;
        address creator;
        bool cancelled;
        uint256 houseFeeBps;     // creator rake in basis points
        Market[] markets;
    }

    struct BetPosition {
        bool exists;
        bool claimed;
        uint8 outcomeIndex;
        euint64 stakeCipher;
        uint256 amountPaid;
    }

    uint256 public constant MAX_FEE_BPS = 1_000; // 10%
    uint256 public constant MIN_LOCK_DELAY = 30 minutes;
    uint8 public constant MIN_OUTCOMES = 2;
    uint8 public constant MAX_OUTCOMES = 6;

    mapping(string => Fight) private fights;
    string[] private fightIds;
    mapping(bytes32 => BetPosition) private betPositions;

    event FightCreated(
        string indexed fightId,
        address indexed creator,
        string fighterA,
        string fighterB,
        string fighterAImg,
        string fighterBImg,
        uint256 lockTime
    );
    event FightCancelled(string indexed fightId);
    event MarketAdded(string indexed fightId, uint256 indexed marketIndex, string marketId, uint8 outcomeCount);
    event BetPlaced(string indexed fightId, uint256 indexed marketIndex, address indexed bettor, uint8 outcomeIndex, uint256 amount);
    event BetAdjusted(string indexed fightId, uint256 indexed marketIndex, address indexed bettor, uint8 newOutcomeIndex);
    event BetCancelled(string indexed fightId, uint256 indexed marketIndex, address indexed bettor, uint256 refundAmount);
    event MarketSettled(string indexed fightId, uint256 indexed marketIndex, uint8 winningOutcome, bool pushAll);
    event PayoutClaimed(string indexed fightId, uint256 indexed marketIndex, address indexed bettor, uint256 payout);
    event RefundClaimed(string indexed fightId, uint256 indexed marketIndex, address indexed bettor, uint256 refund);

    /** -------------------- Fight management -------------------- */

    function createFight(
        string calldata fightId,
        string calldata fighterA,
        string calldata fighterB,
        string calldata fighterAImg,
        string calldata fighterBImg,
        string calldata weightClass,
        uint256 lockTime,
        uint256 houseFeeBps
    ) external {
        Fight storage fight = fights[fightId];
        if (fight.exists) revert("Fight exists");
        require(bytes(fightId).length > 0, "id required");
        require(lockTime > block.timestamp + MIN_LOCK_DELAY, "lock too soon");
        require(houseFeeBps <= MAX_FEE_BPS, "fee too high");

        fight.exists = true;
        fight.fightId = fightId;
        fight.fighterA = fighterA;
        fight.fighterB = fighterB;
        fight.fighterAImg = fighterAImg;
        fight.fighterBImg = fighterBImg;
        fight.weightClass = weightClass;
        fight.lockTime = lockTime;
        fight.creator = msg.sender;
        fight.houseFeeBps = houseFeeBps;

        fightIds.push(fightId);
        emit FightCreated(fightId, msg.sender, fighterA, fighterB, fighterAImg, fighterBImg, lockTime);
    }

    function addMarket(
        string calldata fightId,
        string calldata marketId,
        string calldata description,
        uint256 minBet,
        string[] calldata outcomeLabels
    ) external {
        Fight storage fight = _getFight(fightId);
        require(msg.sender == fight.creator, "only creator");
        require(!fight.cancelled, "fight cancelled");
        require(block.timestamp < fight.lockTime, "locked");
        require(bytes(marketId).length > 0, "market id");
        require(outcomeLabels.length >= MIN_OUTCOMES && outcomeLabels.length <= MAX_OUTCOMES, "outcome range");

        // prevent duplicate market ids
        for (uint256 i = 0; i < fight.markets.length; i++) {
            require(keccak256(bytes(fight.markets[i].marketId)) != keccak256(bytes(marketId)), "market exists");
        }

        Market storage market = fight.markets.push();
        market.marketId = marketId;
        market.description = description;
        market.minBet = minBet;
        market.winningOutcome = type(uint8).max;

        for (uint256 j = 0; j < outcomeLabels.length; j++) {
            MarketOutcome storage outcome = market.outcomes.push();
            outcome.label = outcomeLabels[j];
            outcome.exposure = FHE.asEuint64(0);
            FHE.allowThis(outcome.exposure);
        }

        emit MarketAdded(fightId, fight.markets.length - 1, marketId, uint8(outcomeLabels.length));
    }

    function cancelFight(string calldata fightId) external {
        Fight storage fight = _getFight(fightId);
        require(msg.sender == fight.creator, "only creator");
        require(block.timestamp < fight.lockTime, "already locked");
        require(!fight.cancelled, "already");
        fight.cancelled = true;
        emit FightCancelled(fightId);
    }

    /** -------------------- Betting lifecycle -------------------- */

    function placeBet(
        string calldata fightId,
        uint8 marketIndex,
        uint8 outcomeIndex,
        externalEuint64 encryptedStake,
        bytes calldata proof
    ) external payable {
        Fight storage fight = _getFight(fightId);
        require(!fight.cancelled, "fight cancelled");
        require(block.timestamp < fight.lockTime, "locked");
        require(marketIndex < fight.markets.length, "market oob");

        Market storage market = fight.markets[marketIndex];
        require(!market.settled, "market settled");
        require(outcomeIndex < market.outcomes.length, "outcome oob");
        require(msg.value >= market.minBet, "bet too low");

        bytes32 key = _betKey(fightId, marketIndex, msg.sender);
        BetPosition storage position = betPositions[key];
        require(!position.exists, "bet exists");

        euint64 stake = FHE.fromExternal(encryptedStake, proof);
        _updateExposure(market, outcomeIndex, stake, true);
        FHE.allow(stake, msg.sender);

        MarketOutcome storage outcome = market.outcomes[outcomeIndex];
        outcome.picks += 1;
        outcome.totalStake += msg.value;
        market.pool += msg.value;

        position.exists = true;
        position.claimed = false;
        position.outcomeIndex = outcomeIndex;
        position.stakeCipher = stake;
        position.amountPaid = msg.value;

        emit BetPlaced(fightId, marketIndex, msg.sender, outcomeIndex, msg.value);
    }

    function adjustBet(
        string calldata fightId,
        uint8 marketIndex,
        uint8 newOutcomeIndex,
        externalEuint64 newEncryptedStake,
        bytes calldata proof
    ) external {
        Fight storage fight = _getFight(fightId);
        require(!fight.cancelled, "fight cancelled");
        require(block.timestamp < fight.lockTime, "locked");
        require(marketIndex < fight.markets.length, "market oob");

        Market storage market = fight.markets[marketIndex];
        require(!market.settled, "market settled");
        require(newOutcomeIndex < market.outcomes.length, "outcome oob");

        bytes32 key = _betKey(fightId, marketIndex, msg.sender);
        BetPosition storage position = betPositions[key];
        require(position.exists, "missing bet");

        MarketOutcome storage oldOutcome = market.outcomes[position.outcomeIndex];
        _updateExposure(market, position.outcomeIndex, position.stakeCipher, false);
        if (oldOutcome.picks > 0) oldOutcome.picks -= 1;
        if (oldOutcome.totalStake >= position.amountPaid) {
            oldOutcome.totalStake -= position.amountPaid;
        } else {
            oldOutcome.totalStake = 0;
        }

        euint64 newStake = FHE.fromExternal(newEncryptedStake, proof);
        _updateExposure(market, newOutcomeIndex, newStake, true);
        FHE.allow(newStake, msg.sender);

        MarketOutcome storage outcome = market.outcomes[newOutcomeIndex];
        outcome.picks += 1;
        outcome.totalStake += position.amountPaid;

        position.outcomeIndex = newOutcomeIndex;
        position.stakeCipher = newStake;

        emit BetAdjusted(fightId, marketIndex, msg.sender, newOutcomeIndex);
    }

    function cancelBet(string calldata fightId, uint8 marketIndex) external {
        Fight storage fight = _getFight(fightId);
        require(block.timestamp < fight.lockTime, "locked");
        require(marketIndex < fight.markets.length, "market oob");
        Market storage market = fight.markets[marketIndex];
        require(!market.settled, "market settled");

        bytes32 key = _betKey(fightId, marketIndex, msg.sender);
        BetPosition storage position = betPositions[key];
        require(position.exists, "missing bet");

        MarketOutcome storage outcome = market.outcomes[position.outcomeIndex];
        _updateExposure(market, position.outcomeIndex, position.stakeCipher, false);
        if (outcome.picks > 0) outcome.picks -= 1;
        if (outcome.totalStake >= position.amountPaid) {
            outcome.totalStake -= position.amountPaid;
        } else {
            outcome.totalStake = 0;
        }
        if (market.pool >= position.amountPaid) {
            market.pool -= position.amountPaid;
        } else {
            market.pool = 0;
        }

        uint256 refund = position.amountPaid;
        delete betPositions[key];

        (bool sent, ) = payable(msg.sender).call{ value: refund }("");
        require(sent, "refund failed");

        emit BetCancelled(fightId, marketIndex, msg.sender, refund);
    }

    /** -------------------- Settlement -------------------- */

    function settleMarket(
        string calldata fightId,
        uint8 marketIndex,
        uint8 winningOutcome
    ) external {
        Fight storage fight = _getFight(fightId);
        require(msg.sender == fight.creator, "only creator");
        require(!fight.cancelled, "fight cancelled");
        require(block.timestamp >= fight.lockTime, "too early");
        require(marketIndex < fight.markets.length, "market oob");

        Market storage market = fight.markets[marketIndex];
        require(!market.settled, "market settled");
        require(winningOutcome < market.outcomes.length, "outcome oob");

        MarketOutcome storage outcome = market.outcomes[winningOutcome];
        market.winningOutcome = winningOutcome;
        market.winnerCount = outcome.picks;
        market.winnerStake = outcome.totalStake;
        market.pushAll = (outcome.totalStake == 0);
        market.settled = true;

        if (!market.pushAll && market.pool > 0) {
            uint256 fee = (market.pool * fight.houseFeeBps) / 10_000;
            if (fee > 0) {
                market.pool -= fee;
                (bool sent, ) = payable(fight.creator).call{ value: fee }("");
                require(sent, "fee transfer");
            }
        }
        market.distributablePool = market.pool;

        emit MarketSettled(fightId, marketIndex, winningOutcome, market.pushAll);
    }

    /** -------------------- Claims -------------------- */

    function claimPayout(string calldata fightId, uint8 marketIndex) external {
        Fight storage fight = _getFight(fightId);
        require(!fight.cancelled, "fight cancelled");
        require(marketIndex < fight.markets.length, "market oob");

        Market storage market = fight.markets[marketIndex];
        require(market.settled, "not settled");
        require(!market.pushAll, "push all");

        bytes32 key = _betKey(fightId, marketIndex, msg.sender);
        BetPosition storage position = betPositions[key];
        require(position.exists, "missing bet");
        require(!position.claimed, "claimed");
        require(position.outcomeIndex == market.winningOutcome, "not winner");
        require(market.winnerStake > 0, "no stake");

        position.claimed = true;
        uint256 payout = (position.amountPaid * market.distributablePool) / market.winnerStake;
        delete betPositions[key];

        (bool sent, ) = payable(msg.sender).call{ value: payout }("");
        require(sent, "payout failed");

        emit PayoutClaimed(fightId, marketIndex, msg.sender, payout);
    }

    function claimRefund(string calldata fightId, uint8 marketIndex) external {
        Fight storage fight = _getFight(fightId);
        require(marketIndex < fight.markets.length, "market oob");
        Market storage market = fight.markets[marketIndex];

        bytes32 key = _betKey(fightId, marketIndex, msg.sender);
        BetPosition storage position = betPositions[key];
        require(position.exists, "missing bet");
        require(!position.claimed, "claimed");
        require(fight.cancelled || (market.settled && market.pushAll), "not refundable");

        position.claimed = true;
        uint256 refund = position.amountPaid;
        delete betPositions[key];

        (bool sent, ) = payable(msg.sender).call{ value: refund }("");
        require(sent, "refund failed");

        emit RefundClaimed(fightId, marketIndex, msg.sender, refund);
    }

    /** -------------------- Views -------------------- */

    function listFightIds() external view returns (string[] memory) {
        return fightIds;
    }

    function getFightSummary(string calldata fightId)
        external
        view
        returns (
            string memory fighterA,
            string memory fighterB,
            string memory fighterAImg,
            string memory fighterBImg,
            string memory weightClass,
            uint256 lockTime,
            bool cancelled,
            address creator,
            uint256 marketCount
        )
    {
        Fight storage fight = _getFight(fightId);
        return (
            fight.fighterA,
            fight.fighterB,
            fight.fighterAImg,
            fight.fighterBImg,
            fight.weightClass,
            fight.lockTime,
            fight.cancelled,
            fight.creator,
            fight.markets.length
        );
    }

    function getMarketDetails(string calldata fightId, uint8 marketIndex)
        external
        view
        returns (
            string memory marketId,
            string memory description,
            uint256 minBet,
            uint256 pool,
            uint256 distributablePool,
            bool settled,
            bool pushAll,
            uint8 winningOutcome,
            uint256 winnerCount,
            string[] memory labels,
            uint256[] memory picks,
            uint256[] memory stakes,
            bytes32[] memory exposureHandles
        )
    {
        Fight storage fight = _getFight(fightId);
        require(marketIndex < fight.markets.length, "market oob");
        Market storage market = fight.markets[marketIndex];

        uint256 outcomeCount = market.outcomes.length;
        labels = new string[](outcomeCount);
        picks = new uint256[](outcomeCount);
        stakes = new uint256[](outcomeCount);
        exposureHandles = new bytes32[](outcomeCount);

        for (uint256 i = 0; i < outcomeCount; i++) {
            MarketOutcome storage outcome = market.outcomes[i];
            labels[i] = outcome.label;
            picks[i] = outcome.picks;
            stakes[i] = outcome.totalStake;
            exposureHandles[i] = FHE.toBytes32(outcome.exposure);
        }

        return (
            market.marketId,
            market.description,
            market.minBet,
            market.pool,
            market.distributablePool,
            market.settled,
            market.pushAll,
            market.winningOutcome,
            market.winnerCount,
            labels,
            picks,
            stakes,
            exposureHandles
        );
    }

    function getBet(string calldata fightId, uint8 marketIndex, address user)
        external
        view
        returns (bool exists, bool claimed, uint8 outcomeIndex, uint256 amountPaid)
    {
        bytes32 key = _betKey(fightId, marketIndex, user);
        BetPosition storage position = betPositions[key];
        if (!position.exists) {
            return (false, false, 0, 0);
        }
        return (position.exists, position.claimed, position.outcomeIndex, position.amountPaid);
    }

    /** -------------------- Internal helpers -------------------- */

    function _getFight(string memory fightId) internal view returns (Fight storage fight) {
        fight = fights[fightId];
        require(fight.exists, "fight missing");
    }

    function _updateExposure(Market storage market, uint8 outcomeIndex, euint64 stake, bool add) internal {
        MarketOutcome storage outcome = market.outcomes[outcomeIndex];
        if (add) {
            outcome.exposure = FHE.add(outcome.exposure, stake);
        } else {
            outcome.exposure = FHE.sub(outcome.exposure, stake);
        }
        FHE.allowThis(outcome.exposure);
    }

    function _betKey(string memory fightId, uint8 marketIndex, address user) internal pure returns (bytes32) {
        return keccak256(abi.encode(fightId, marketIndex, user));
    }
}
