import { useAccount, useConnect, useDisconnect } from "wagmi";
import { injected } from "wagmi/connectors";
import { useBalance } from "wagmi";
import { useReadContract } from "wagmi";
import { ASTR_ABI } from "./abi";
import { ASTR_ADDRESS } from "./config";
import { CreateMarket } from "./CreateMarket";
import { MarketList } from "./MarketList";
import { formatEther } from "viem";

function WalletInfo() {
  const { address } = useAccount();
  const { data: astrBalance } = useReadContract({
    address: ASTR_ADDRESS as `0x${string}`,
    abi: ASTR_ABI,
    functionName: "balanceOf",
    args: [address!],
  });

  const { data: ethBalance } = useBalance({ address });

  return (
    <div className="flex items-center gap-3">
      <span className="rounded-lg bg-gray-800 px-3 py-1.5 text-sm font-mono text-gray-400">
        {address?.slice(0, 6)}...{address?.slice(-4)}
      </span>
      <span className="text-sm text-purple-400">
        {astrBalance ? Number(formatEther(astrBalance)).toFixed(2) : "0"} ASTR
      </span>
      <span className="text-sm text-gray-500">
        {ethBalance ? Number(ethBalance.value.toString()).toFixed(4) : "0"} ETH
      </span>
    </div>
  );
}

function App() {
  const { isConnected } = useAccount();
  const { connect } = useConnect();
  const { disconnect } = useDisconnect();

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <header className="border-b border-gray-800 px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-purple-400">
              ASTR Predict
            </h1>
            <p className="text-sm text-gray-500">
              Prediction Market on Soneium
            </p>
          </div>
          <div className="flex items-center gap-3">
            {isConnected ? (
              <>
                <WalletInfo />
                <button
                  onClick={() => disconnect()}
                  className="rounded-lg border border-gray-700 px-4 py-1.5 text-sm text-gray-400 hover:bg-gray-800"
                >
                  Disconnect
                </button>
              </>
            ) : (
              <button
                onClick={() => connect({ connector: injected() })}
                className="rounded-lg bg-purple-600 px-5 py-1.5 text-sm font-medium hover:bg-purple-700"
              >
                Connect Wallet
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-6 py-8">
        {!isConnected ? (
          <div className="flex flex-col items-center justify-center py-32 text-center">
            <div className="mb-4 text-6xl">🎯</div>
            <h2 className="mb-2 text-2xl font-semibold">
              Predict the Future with ASTR
            </h2>
            <p className="mb-6 max-w-md text-gray-500">
              Create markets, place bets, and earn ASTR tokens on Soneium.
              Connect your wallet to get started.
            </p>
            <button
              onClick={() => connect({ connector: injected() })}
              className="rounded-xl bg-purple-600 px-8 py-3 text-lg font-medium hover:bg-purple-700"
            >
              Connect Wallet
            </button>
          </div>
        ) : (
          <>
            <CreateMarket />
            <MarketList />
          </>
        )}
      </main>
    </div>
  );
}

export default App;
