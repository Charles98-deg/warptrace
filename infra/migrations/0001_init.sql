-- WarpTrace initial schema
-- Aligned to packages/types/src/index.ts. All bigint-like values stored as
-- NUMERIC(78,0) (fits uint256) and surfaced to the app as strings.

-- ─── chains ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS chains (
  id             INTEGER PRIMARY KEY,
  name           TEXT        NOT NULL,
  evm_chain_id   INTEGER     NOT NULL,
  blockchain_id  TEXT        NOT NULL UNIQUE,   -- 32-byte hex, Avalanche routing key
  rpc_url        TEXT        NOT NULL,
  teleporter_addr TEXT       NOT NULL,
  is_testnet     BOOLEAN     NOT NULL DEFAULT TRUE,
  logo_url       TEXT
);

-- ─── messages ────────────────────────────────────────────────────────────────
CREATE TYPE message_status AS ENUM (
  'pending', 'relayed', 'delivered', 'executed', 'failed', 'unknown'
);

CREATE TABLE IF NOT EXISTS messages (
  message_id         TEXT PRIMARY KEY,          -- 32-byte hex
  source_chain_id    INTEGER NOT NULL REFERENCES chains(id),
  dest_chain_id      INTEGER REFERENCES chains(id),
  nonce              NUMERIC(78,0) NOT NULL,
  sender_addr        TEXT NOT NULL,
  receiver_addr      TEXT NOT NULL,
  required_gas_limit NUMERIC(78,0) NOT NULL DEFAULT 0,
  status             message_status NOT NULL DEFAULT 'pending',
  fee_asset          TEXT,
  fee_amount         NUMERIC(78,0),
  created_at_block   NUMERIC(78,0) NOT NULL,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_messages_status       ON messages (status);
CREATE INDEX IF NOT EXISTS idx_messages_source_chain ON messages (source_chain_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at   ON messages (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_sender       ON messages (sender_addr);
CREATE INDEX IF NOT EXISTS idx_messages_receiver     ON messages (receiver_addr);

-- ─── transactions ────────────────────────────────────────────────────────────
CREATE TYPE tx_role AS ENUM ('source_send', 'dest_receive');

CREATE TABLE IF NOT EXISTS transactions (
  hash         TEXT NOT NULL,
  chain_id     INTEGER NOT NULL REFERENCES chains(id),
  message_id   TEXT NOT NULL REFERENCES messages(message_id) ON DELETE CASCADE,
  role         tx_role NOT NULL,
  block_number NUMERIC(78,0) NOT NULL,
  from_addr    TEXT NOT NULL,
  to_addr      TEXT NOT NULL,
  gas_used     NUMERIC(78,0) NOT NULL DEFAULT 0,
  status       SMALLINT NOT NULL,               -- receipt status 0/1
  timestamp    TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (hash, chain_id)
);

CREATE INDEX IF NOT EXISTS idx_transactions_message ON transactions (message_id);

-- ─── events ──────────────────────────────────────────────────────────────────
CREATE TYPE teleporter_event_name AS ENUM (
  'SendCrossChainMessage', 'ReceiveCrossChainMessage',
  'MessageExecuted', 'MessageExecutionFailed'
);

CREATE TABLE IF NOT EXISTS events (
  id         BIGSERIAL PRIMARY KEY,
  tx_hash    TEXT NOT NULL,
  chain_id   INTEGER NOT NULL REFERENCES chains(id),
  message_id TEXT NOT NULL REFERENCES messages(message_id) ON DELETE CASCADE,
  name       teleporter_event_name NOT NULL,
  log_index  INTEGER NOT NULL,
  args_json  JSONB NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (tx_hash, chain_id, log_index)
);

CREATE INDEX IF NOT EXISTS idx_events_message ON events (message_id);

-- ─── payloads ────────────────────────────────────────────────────────────────
CREATE TYPE payload_kind AS ENUM ('ictt_transfer', 'raw_call', 'unknown');

CREATE TABLE IF NOT EXISTS payloads (
  message_id    TEXT PRIMARY KEY REFERENCES messages(message_id) ON DELETE CASCADE,
  raw           TEXT NOT NULL,                  -- hex
  decoded_kind  payload_kind NOT NULL DEFAULT 'unknown',
  function_name TEXT,
  params_json   JSONB,
  abi_matched   BOOLEAN NOT NULL DEFAULT FALSE
);

-- ─── failures ────────────────────────────────────────────────────────────────
CREATE TYPE failure_category AS ENUM (
  'execution_reverted', 'out_of_gas', 'not_relayed',
  'invalid_payload', 'unsupported_chain', 'rpc_timeout', 'unknown'
);

CREATE TABLE IF NOT EXISTS failures (
  message_id    TEXT PRIMARY KEY REFERENCES messages(message_id) ON DELETE CASCADE,
  category      failure_category NOT NULL DEFAULT 'unknown',
  confidence    REAL NOT NULL DEFAULT 0,
  reason        TEXT NOT NULL DEFAULT '',
  evidence_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  suggested_fix TEXT NOT NULL DEFAULT ''
);

-- ─── timeline ────────────────────────────────────────────────────────────────
CREATE TYPE timeline_step AS ENUM (
  'created', 'relayed', 'received', 'executed', 'failed'
);

CREATE TABLE IF NOT EXISTS timeline_entries (
  id          BIGSERIAL PRIMARY KEY,
  message_id  TEXT NOT NULL REFERENCES messages(message_id) ON DELETE CASCADE,
  step        timeline_step NOT NULL,
  chain_id    INTEGER NOT NULL REFERENCES chains(id),
  tx_hash     TEXT,
  occurred_at TIMESTAMPTZ NOT NULL,
  ordinal     INTEGER NOT NULL,
  UNIQUE (message_id, step, ordinal)
);

CREATE INDEX IF NOT EXISTS idx_timeline_message ON timeline_entries (message_id, ordinal);

-- ─── indexer cursor (per-chain sync progress) ────────────────────────────────
CREATE TABLE IF NOT EXISTS indexer_cursors (
  chain_id             INTEGER PRIMARY KEY REFERENCES chains(id),
  last_indexed_block   NUMERIC(78,0) NOT NULL DEFAULT 0,
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);
