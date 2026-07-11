import { useState } from "react";
import { useWriteContract } from "wagmi";
import { PREDICTION_MARKET_ABI, PREDICTION_MARKET_ADDRESS } from "./abi";

export function CreateMarket() {
  const [question, setQuestion] = useState("");
  const [days, setDays] = useState(3);
  const { writeContract, isPending } = useWriteContract();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const endTime = BigInt(Math.floor(Date.now() / 1000) + days * 86400);
    writeContract({
      address: PREDICTION_MARKET_ADDRESS,
      abi: PREDICTION_MARKET_ABI,
      functionName: "createMarket",
      args: [question, endTime],
    });
    setQuestion("");
  };

  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900 p-6">
      <h2 className="mb-4 text-lg font-semibold">Create Market</h2>
      <form onSubmit={handleSubmit} className="flex gap-3">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="e.g. &quot;Will ASTR reach 5k by Dec 2026?&quot;"
          className="flex-1 rounded-lg border border-gray-700 bg-gray-800 px-4 py-2 text-sm focus:border-purple-500 focus:outline-none"
          required
        />
        <select
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm"
        >
          <option value={1}>1 day</option>
          <option value={3}>3 days</option>
          <option value={7}>7 days</option>
          <option value={14}>14 days</option>
          <option value={30}>30 days</option>
        </select>
        <button
          type="submit"
          disabled={isPending || !question}
          className="rounded-lg bg-purple-600 px-5 py-2 text-sm font-medium hover:bg-purple-700 disabled:opacity-50"
        >
          {isPending ? "Creating..." : "Create"}
        </button>
      </form>
    </div>
  );
}
