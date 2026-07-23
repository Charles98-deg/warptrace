import { parseAbi } from "viem";

// TeleporterMessenger canonical event ABI. WarpTrace tracks the four lifecycle
// events. The nested TeleporterMessage struct is flattened to the fields we
// persist; full message contents live in the log's `message` tuple.
export const teleporterAbi = parseAbi([
  "struct TeleporterMessageReceipt { uint256 receivedMessageNonce; address relayerRewardAddress; }",
  "struct TeleporterFeeInfo { address feeTokenAddress; uint256 amount; }",
  "struct TeleporterMessage { uint256 messageNonce; address originSenderAddress; bytes32 destinationBlockchainID; address destinationAddress; uint256 requiredGasLimit; address[] allowedRelayerAddresses; TeleporterMessageReceipt[] receipts; bytes message; }",
  "event SendCrossChainMessage(bytes32 indexed destinationBlockchainID, bytes32 indexed messageID, TeleporterMessage message, TeleporterFeeInfo feeInfo)",
  "event ReceiveCrossChainMessage(bytes32 indexed sourceBlockchainID, bytes32 indexed messageID, address indexed deliverer, address rewardRedeemer, TeleporterMessage message)",
  "event MessageExecuted(bytes32 indexed sourceBlockchainID, bytes32 indexed messageID)",
  "event MessageExecutionFailed(bytes32 indexed sourceBlockchainID, bytes32 indexed messageID, TeleporterMessage message)",
]);

// Event name → the TeleporterEventName enum in @warptrace/types.
export const EVENT_NAMES = [
  "SendCrossChainMessage",
  "ReceiveCrossChainMessage",
  "MessageExecuted",
  "MessageExecutionFailed",
] as const;
