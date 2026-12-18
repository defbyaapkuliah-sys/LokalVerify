import { ethers } from "ethers";

export async function connectPhantom() {
  const phantom = window.phantom?.ethereum;

  if (!phantom) {
    throw new Error("Phantom Wallet belum terinstal");
  }

  await phantom.request({
    method: "eth_requestAccounts"
  });

  await phantom.request({
    method: "wallet_switchEthereumChain",
    params: [{ chainId: "0xaa36a7" }]
  });

  const provider = new ethers.BrowserProvider(phantom);
  const signer = await provider.getSigner();

  return {
    address: await signer.getAddress(),
    provider,
    signer
  };
}