import { http, createConfig } from "wagmi";
import { soneium, soneiumMinato } from "wagmi/chains";

export const config = createConfig({
  chains: [soneiumMinato, soneium],
  transports: {
    [soneiumMinato.id]: http("https://rpc.minato.soneium.org"),
    [soneium.id]: http("https://rpc.soneium.org"),
  },
});

export const ASTR_ADDRESS = "0x2CAE934a1e84F693fbb78CA5ED3B0A6893259441";
export const PREDICTION_MARKET_ADDRESS = "0x0000000000000000000000000000000000000000"; // update after deploy
