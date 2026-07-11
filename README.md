# ASTR Predict

Prediction market on Soneium powered by ASTR.

## Smart Contracts (Foundry)

```
forge build
forge test
forge script script/DeployPredictionMarket.s.sol --rpc-url soneium_minato --broadcast
```

## Frontend (React + Vite + wagmi)

```
cd frontend
npm install
npm run dev
```

## Architecture

- `src/PredictionMarket.sol` — main contract (create markets, bet, resolve, claim)
- `src/interfaces/IASTR.sol` — ASTR token interface
- `frontend/` — React SPA with wallet connect, market creation, betting, claiming

