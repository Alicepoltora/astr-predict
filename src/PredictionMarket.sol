pragma solidity ^0.8.26;

import "./interfaces/IASTR.sol";

contract PredictionMarket {
    IASTR public astr;
    address public owner;
    uint256 public marketCount;
    uint256 public constant FEE_BPS = 200; // 2% protocol fee

    enum MarketStatus { Open, Closed, Resolved }

    struct Market {
        uint256 id;
        string question;
        address creator;
        uint256 endTime;
        MarketStatus status;
        uint256 totalYes;
        uint256 totalNo;
        uint256 winningOutcome; // 0 = unresolved, 1 = Yes, 2 = No
    }

    struct Bet {
        uint256 marketId;
        uint256 amount;
        uint256 outcome; // 1 = Yes, 2 = No
        bool claimed;
    }

    mapping(uint256 => Market) public markets;
    mapping(address => Bet[]) public bets;
    mapping(uint256 => address[]) public participants;

    event MarketCreated(uint256 indexed id, string question, address indexed creator, uint256 endTime);
    event BetPlaced(uint256 indexed marketId, address indexed user, uint256 amount, uint256 outcome);
    event MarketResolved(uint256 indexed marketId, uint256 winningOutcome);
    event Claimed(uint256 indexed marketId, address indexed user, uint256 amount);

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    constructor(address _astr) {
        require(_astr != address(0), "Invalid ASTR address");
        astr = IASTR(_astr);
        owner = msg.sender;
    }

    function createMarket(string calldata _question, uint256 _endTime) external returns (uint256) {
        require(_endTime > block.timestamp, "End time must be in future");
        require(bytes(_question).length > 0, "Question cannot be empty");

        marketCount++;
        uint256 id = marketCount;

        markets[id] = Market({
            id: id,
            question: _question,
            creator: msg.sender,
            endTime: _endTime,
            status: MarketStatus.Open,
            totalYes: 0,
            totalNo: 0,
            winningOutcome: 0
        });

        emit MarketCreated(id, _question, msg.sender, _endTime);
        return id;
    }

    function bet(uint256 _marketId, uint256 _outcome, uint256 _amount) external {
        Market storage m = markets[_marketId];
        require(m.status == MarketStatus.Open, "Market not open");
        require(block.timestamp < m.endTime, "Market ended");
        require(_outcome == 1 || _outcome == 2, "Invalid outcome");
        require(_amount > 0, "Amount must be > 0");

        require(
            astr.transferFrom(msg.sender, address(this), _amount),
            "ASTR transfer failed"
        );

        if (_outcome == 1) {
            m.totalYes += _amount;
        } else {
            m.totalNo += _amount;
        }

        bets[msg.sender].push(Bet({
            marketId: _marketId,
            amount: _amount,
            outcome: _outcome,
            claimed: false
        }));

        if (bets[msg.sender].length == 1) {
            participants[_marketId].push(msg.sender);
        }

        emit BetPlaced(_marketId, msg.sender, _amount, _outcome);
    }

    function resolveMarket(uint256 _marketId, uint256 _winningOutcome) external {
        Market storage m = markets[_marketId];
        require(msg.sender == m.creator || msg.sender == owner, "Not authorized");
        require(m.status == MarketStatus.Open, "Market not open");
        require(block.timestamp >= m.endTime, "Market still active");
        require(_winningOutcome == 1 || _winningOutcome == 2, "Invalid outcome");

        m.status = MarketStatus.Resolved;
        m.winningOutcome = _winningOutcome;

        emit MarketResolved(_marketId, _winningOutcome);
    }

    function claim(uint256 _marketId) external {
        Market storage m = markets[_marketId];
        require(m.status == MarketStatus.Resolved, "Market not resolved");

        Bet[] storage userBets = bets[msg.sender];
        uint256 totalPayout;

        for (uint256 i = 0; i < userBets.length; i++) {
            Bet storage b = userBets[i];
            if (b.marketId == _marketId && !b.claimed && b.outcome == m.winningOutcome) {
                b.claimed = true;
                uint256 winningPool = m.winningOutcome == 1 ? m.totalYes : m.totalNo;
                uint256 totalPool = m.totalYes + m.totalNo;
                uint256 payout = (b.amount * totalPool) / winningPool;
                uint256 fee = (payout * FEE_BPS) / 10000;
                totalPayout += payout - fee;
            }
        }

        require(totalPayout > 0, "Nothing to claim");

        require(astr.transfer(msg.sender, totalPayout), "Claim transfer failed");
        emit Claimed(_marketId, msg.sender, totalPayout);
    }

    function cancelMarket(uint256 _marketId) external {
        Market storage m = markets[_marketId];
        require(msg.sender == m.creator || msg.sender == owner, "Not authorized");
        require(m.status == MarketStatus.Open, "Market not open");
        require(block.timestamp >= m.endTime, "Market still active");

        m.status = MarketStatus.Closed;
    }

    function withdrawFees() external onlyOwner {
        uint256 balance = astr.balanceOf(address(this));
        uint256 totalLocked;
        for (uint256 i = 1; i <= marketCount; i++) {
            Market storage m = markets[i];
            if (m.status == MarketStatus.Open) {
                totalLocked += m.totalYes + m.totalNo;
            }
        }
        uint256 fees = balance > totalLocked ? balance - totalLocked : 0;
        require(fees > 0, "No fees to withdraw");
        require(astr.transfer(owner, fees), "Transfer failed");
    }

    function getUserBets(address _user) external view returns (Bet[] memory) {
        return bets[_user];
    }

    function getMarketParticipants(uint256 _marketId) external view returns (address[] memory) {
        return participants[_marketId];
    }
}
