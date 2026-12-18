
const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const network = hre.network.name;
  const [admin, ...otherAccounts] = await hre.ethers.getSigners();

  if (!admin) {
    throw new Error("Akun deployer belum dikonfigurasi.");
  }

  if (!["localhost", "sepolia"].includes(network)) {
    throw new Error("Gunakan jaringan localhost atau sepolia.");
  }

  console.log("Jaringan:", network);
  console.log("Deployer:", admin.address);

  const balance = await hre.ethers.provider.getBalance(admin.address);
  console.log("Saldo:", hre.ethers.formatEther(balance), "ETH");

  const contract = await hre.ethers.deployContract("GulaTrace");
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  console.log("Kontrak berhasil di-deploy:", address);

  if (network === "localhost") {
    const roles = [1, 2, 3, 3, 3];

    if (otherAccounts.length < roles.length) {
      throw new Error("Akun lokal tidak mencukupi.");
    }

    for (let i = 0; i < roles.length; i++) {
      const tx = await contract.setRole(
        otherAccounts[i].address,
        roles[i]
      );
      await tx.wait();
    }

    console.log("Peran akun lokal berhasil diatur.");
  } else {
    console.log("Admin Sepolia:", admin.address);
    console.log("Peran pengguna Sepolia belum diatur.");
  }

  const config = {
    address: address,
    rpc: network === "localhost"
      ? "http://127.0.0.1:8545"
      : process.env.SEPOLIA_RPC_URL,
    chainId: network === "localhost" ? 31337 : 11155111
  };

  const configPath = path.join(
    __dirname,
    "../../src/chain-config.json"
  );

  fs.writeFileSync(
    configPath,
    JSON.stringify(config, null, 2)
  );

  console.log("Konfigurasi frontend diperbarui.");
  console.log("Alamat kontrak:", address);

  if (network === "sepolia") {
    console.log(
      "Etherscan: https://sepolia.etherscan.io/address/" + address
    );
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
