pragma solidity ^0.8.26;

import "forge-std/Test.sol";
import "../src/PredictionMarket.sol";

contract MockASTR {
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    function mint(address to, uint256 amount) external {
        balanceOf[to] += amount;
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        allowance[msg.sender][spender] = amount;
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        require(allowance[from][msg.sender] >= amount, "no allowance");
        require(balanceOf[from] >= amount, "no balance");
        allowance[from][msg.sender] -= amount;
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
        return true;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        require(balanceOf[msg.sender] >= amount, "no balance");
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
        return true;
    }
}

contract PredictionMarketTest is Test {
    PredictionMarket market;
    MockASTR astr;
    address alice = address(0x1);
    address bob = address(0x2);

    function setUp() public {
        astr = new MockASTR();
        market = new PredictionMarket(address(astr));

        astr.mint(alice, 1000 ether);
        astr.mint(bob, 1000 ether);

        vm.prank(alice);
        astr.approve(address(market), type(uint256).max);
        vm.prank(bob);
        astr.approve(address(market), type(uint256).max);
    }

    function testCreateMarket() public {
        uint256 endTime = block.timestamp + 1 days;
        uint256 id = market.createMarket("Will ETH reach $5k by 2026?", endTime);
        assertEq(id, 1);

        (uint256 _id, string memory question, , uint256 _endTime, , , , ) = market.markets(id);
        assertEq(_id, 1);
        assertEq(question, "Will ETH reach $5k by 2026?");
        assertEq(_endTime, endTime);
    }

    function testPlaceBet() public {
        uint256 endTime = block.timestamp + 1 days;
        uint256 id = market.createMarket("Test market", endTime);

        vm.prank(alice);
        market.bet(id, 1, 100 ether);

        PredictionMarket.Bet[] memory userBets = market.getUserBets(alice);
        assertEq(userBets.length, 1);
        assertEq(userBets[0].amount, 100 ether);
        assertEq(userBets[0].outcome, 1);
    }

    function testResolveAndClaim() public {
        uint256 endTime = block.timestamp + 1 days;
        uint256 id = market.createMarket("Test market", endTime);

        vm.prank(alice);
        market.bet(id, 1, 100 ether);
        vm.prank(bob);
        market.bet(id, 2, 50 ether);

        vm.warp(endTime + 1);

        market.resolveMarket(id, 1);

        uint256 balanceBefore = astr.balanceOf(alice);
        vm.prank(alice);
        market.claim(id);

        uint256 balanceAfter = astr.balanceOf(alice);
        assertGt(balanceAfter, balanceBefore);
    }

    function test_RevertWhen_BetAfterEnd() public {
        uint256 endTime = block.timestamp + 1 days;
        uint256 id = market.createMarket("Test market", endTime);

        vm.warp(endTime + 1);

        vm.prank(alice);
        vm.expectRevert("Market ended");
        market.bet(id, 1, 100 ether);
    }
}
