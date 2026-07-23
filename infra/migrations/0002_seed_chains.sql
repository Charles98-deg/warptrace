-- Seed the chains WarpTrace tracks on Fuji testnet.
-- Teleporter (TeleporterMessenger) is deployed at the same canonical address on
-- every Avalanche chain. blockchain_id values are the Fuji routing keys.

INSERT INTO chains (id, name, evm_chain_id, blockchain_id, rpc_url, teleporter_addr, is_testnet, logo_url)
VALUES
  (
    43113,
    'Fuji C-Chain',
    43113,
    '0x7fc93d85c6d62c5b2ac0b519c87010ea5294012d1e407030d6acd0021cac10d5',
    'https://api.avax-test.network/ext/bc/C/rpc',
    '0x253b2784c75e510dD0fF1da844684a1aC0aa5fcf',
    TRUE,
    NULL
  ),
  (
    779672,
    'Dispatch L1',
    779672,
    '0x9f3be606497285d0ffbb5ac9ba24aa60346a9b1812479ed66cb329f394a4b1c7',
    'https://subnets.avax.network/dispatch/testnet/rpc',
    '0x253b2784c75e510dD0fF1da844684a1aC0aa5fcf',
    TRUE,
    NULL
  )
ON CONFLICT (id) DO UPDATE SET
  name            = EXCLUDED.name,
  evm_chain_id    = EXCLUDED.evm_chain_id,
  blockchain_id   = EXCLUDED.blockchain_id,
  rpc_url         = EXCLUDED.rpc_url,
  teleporter_addr = EXCLUDED.teleporter_addr,
  is_testnet      = EXCLUDED.is_testnet;
