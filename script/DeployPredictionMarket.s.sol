pragma solidity ^0.8.26;

import "forge-std/Script.sol";
import "../src/PredictionMarket.sol";

contract DeployPredictionMarket is Script {
    // ASTR address on Soneium Mainnet
    address constant ASTR_MAINNET = 0x2CAE934a1e84F693fbb78CA5ED3B0A6893259441;
    // ASTR is not deployed on Minato testnet natively; use a mock or deploy a test token

    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address astrAddress = ASTR_MAINNET;

        vm.startBroadcast(deployerPrivateKey);

        PredictionMarket market = new PredictionMarket(astrAddress);

        vm.stopBroadcast();

        console.log("PredictionMarket deployed at:", address(market));
        console.log("ASTR token address:", astrAddress);
    }
}
