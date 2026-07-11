import { useReadContract, useWriteContract } from "wagmi";
import { PREDICTION_MARKET_ABI, PREDICTION_MARKET_ADDRESS } from "./abi";
import { useState } from "react";
import { formatEther, parseEther } from "viem";

function MarketCard({ id }: { id: bigint }) {
  const { data: market } = useReadContract({
    address: PREDICTION_MARKET_ADDRESS,
    abi: PREDICTION_MARKET_ABI,
    functionName: "markets",
    args: [id],
  });

  const { writeContract, isPending } = useWriteContract();
  const [betAmount, setBetAmount] = useState("");
  const [selectedOutcome, setSelectedOutcome] = useState<1 | 2>(1);
  const [showBetForm, setShowBetForm] = useState(false);

  if (!market) return null;

  const [marketId, question, , endTime, status, totalYes, totalNo] = market;
  const statusLabels = ["", "Open", "Closed", "Resolved"];
  const statusColors = ["", "text-green-400", "text-yellow-400", "text-blue-400"];
  const isOpen = status === 1;
  const hasEnded = Number(endTime) * 1000 < Date.now();
  const totalPool = totalYes + totalNo;

  const handleBet = async () => {
    if (!betAmount) return;
    const amount = parseEther(betAmount);

    writeContract({
      address: PREDICTION_MARKET_ADDRESS,
      abi: PREDICTION_MARKET_ABI,
      functionName: "bet",
      args: [marketId, BigInt(selectedOutcome), amount],
    });
    setShowBetForm(false);
    setBetAmount("");
  };

  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900 p-5 transition hover:border-gray-700">
      <div className="mb-3 flex items-start justify-between">
        <h3 className="text-base font-medium leading-snug">{question}</h3>
        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColors[Number(status)]} bg-gray-800`}>
          {statusLabels[Number(status)]}
        </span>
      </div>

      <div className="mb-3 flex justify-between text-sm text-gray-500">
        <span>Pool: {formatEther(totalPool)} ASTR</span>
        <span>
          {hasEnded ? "Ended" : `Ends ${new Date(Number(endTime) * 1000).toLocaleDateString()}`}
        </span>
      </div>

      {totalPool > 0 && (
        <div className="mb-4 h-2 overflow-hidden rounded-full bg-gray-800">
          <div
            className="h-full rounded-full bg-purple-500 transition-all"
            style={{ width: `${totalYes > 0 ? Number((totalYes * 100n) / totalPool) : 50}%` }}
          />
        </div>
      )}

      <div className="mb-3 flex gap-2 text-xs text-gray-500">
        <span className="text-green-400">{formatEther(totalYes)} ASTR Yes</span>
        <span>·</span>
        <span className="text-red-400">{formatEther(totalNo)} ASTR No</span>
      </div>

      {isOpen && (
        <div>
          {!showBetForm ? (
            <button
              onClick={() => setShowBetForm(true)}
              className="w-full rounded-lg bg-purple-600 py-2 text-sm font-medium hover:bg-purple-700"
            >
              Place Bet
            </button>
          ) : (
            <div className="space-y-2">
              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedOutcome(1)}
                  className={`flex-1 rounded-lg py-1.5 text-sm font-medium ${
                    selectedOutcome === 1
                      ? "bg-green-600 text-white"
                      : "border border-gray-700 text-gray-400"
                  }`}
                >
                  Yes
                </button>
                <button
                  onClick={() => setSelectedOutcome(2)}
                  className={`flex-1 rounded-lg py-1.5 text-sm font-medium ${
                    selectedOutcome === 2
                      ? "bg-red-600 text-white"
                      : "border border-gray-700 text-gray-400"
                  }`}
                >
                  No
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={betAmount}
                  onChange={(e) => setBetAmount(e.target.value)}
                  placeholder="Amount in ASTR"
                  min="0"
                  step="0.1"
                  className="flex-1 rounded-lg border border-gray-700 bg-gray-800 px-3 py-1.5 text-sm focus:border-purple-500 focus:outline-none"
                />
                <button
                  onClick={handleBet}
                  disabled={isPending || !betAmount}
                  className="rounded-lg bg-purple-600 px-4 py-1.5 text-sm font-medium hover:bg-purple-700 disabled:opacity-50"
                >
                  {isPending ? "..." : "Bet"}
                </button>
                <button
                  onClick={() => setShowBetForm(false)}
                  className="rounded-lg border border-gray-700 px-3 py-1.5 text-sm text-gray-500 hover:bg-gray-800"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {hasEnded && status === 3 && (
        <button
          onClick={() =>
            writeContract({
              address: PREDICTION_MARKET_ADDRESS,
              abi: PREDICTION_MARKET_ABI,
              functionName: "claim",
              args: [marketId],
            })
          }
          disabled={isPending}
          className="w-full rounded-lg border border-purple-600 py-2 text-sm font-medium text-purple-400 hover:bg-purple-600/10 disabled:opacity-50"
        >
          {isPending ? "Claiming..." : "Claim Winnings"}
        </button>
      )}
    </div>
  );
}

export function MarketList() {
  const { data: marketCount } = useReadContract({
    address: PREDICTION_MARKET_ADDRESS,
    abi: PREDICTION_MARKET_ABI,
    functionName: "marketCount",
  });

  const totalMarkets = marketCount ? Number(marketCount) : 0;
  const marketIds = Array.from({ length: totalMarkets }, (_, i) => BigInt(i + 1));

  if (totalMarkets === 0) {
    return (
      <div className="rounded-xl border border-dashed border-gray-800 p-12 text-center">
        <p className="text-gray-500">No markets yet. Create the first one!</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Markets ({totalMarkets})</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {[...marketIds].reverse().map((id) => (
          <MarketCard key={id.toString()} id={id} />
        ))}
      </div>
    </div>
  );
}
