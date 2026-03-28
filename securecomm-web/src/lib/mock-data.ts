export type Conversation = {
  id: string;
  name: string;
  preview: string;
  time: string;
  unread: number;
  status: "online" | "offline";
  verified: boolean;
  queued?: boolean;
};

export type RequestItem = {
  id: string;
  name: string;
  requestedAt: string;
};

export type ContactItem = {
  id: string;
  name: string;
  fingerprint: string;
  verified: boolean;
  lastSeen: string;
  status: string;
};

export type BlockedUserItem = {
  id: string;
  name: string;
  reason: string;
};

export type SearchUser = {
  id: string;
  name: string;
  email: string;
  sent: boolean;
};

export const conversations: Conversation[] = [
  {
    id: "alice",
    name: "alice_chan",
    preview: "TTL set to 10 minutes. Last message delivered.",
    time: "14:25",
    unread: 2,
    status: "online",
    verified: true,
  },
  {
    id: "brian",
    name: "brian_ng",
    preview: "Offline ciphertext queued on server.",
    time: "12:10",
    unread: 0,
    status: "offline",
    verified: false,
    queued: true,
  },
  {
    id: "charlie",
    name: "charlie_li",
    preview: "Identity key changed. Re-verification recommended.",
    time: "Yesterday",
    unread: 1,
    status: "offline",
    verified: false,
  },
];

export const messages = [
  {
    id: "m1",
    direction: "incoming" as const,
    body: "Queued ciphertext arrived. Can you confirm fingerprint after class?",
    time: "14:11",
  },
  {
    id: "m2",
    direction: "outgoing" as const,
    body: "Ciphertext queued while recipient was offline. The server should relay it after reconnect.",
    time: "14:13",
    status: "Queued",
  },
  {
    id: "m3",
    direction: "outgoing" as const,
    body: "Confirmed. Delivery ack protected with conversation key.",
    time: "14:16",
    status: "Delivered",
  },
  {
    id: "m4",
    direction: "incoming" as const,
    body: "Set this thread to self-destruct after 10 minutes.",
    time: "14:18",
  },
  {
    id: "m5",
    direction: "outgoing" as const,
    body: "TTL applied. Local deletion will run after expiry.",
    time: "14:25",
    status: "Sent",
  },
];

export const incomingRequests: RequestItem[] = [
  { id: "req1", name: "denise_lam", requestedAt: "2 hours ago" },
  { id: "req2", name: "ethan_wong", requestedAt: "Yesterday" },
];

export const outgoingRequests: RequestItem[] = [
  { id: "req3", name: "frankie_ho", requestedAt: "Pending since 10:02" },
];

export const contacts: ContactItem[] = [
  {
    id: "alice",
    name: "alice_chan",
    fingerprint: "A1F2-8D33-9012-BC44",
    verified: true,
    lastSeen: "Online now",
    status: "Friend",
  },
  {
    id: "brian",
    name: "brian_ng",
    fingerprint: "77CE-4A21-11D2-5F0B",
    verified: false,
    lastSeen: "Last seen 4 hours ago",
    status: "Friend",
  },
  {
    id: "charlie",
    name: "charlie_li",
    fingerprint: "11AB-0E91-9930-EE72",
    verified: false,
    lastSeen: "Key changed recently",
    status: "Friend",
  },
];

export const blockedUsers: BlockedUserItem[] = [
  { id: "blk1", name: "spam_sender_1", reason: "Repeated unsolicited requests" },
  { id: "blk2", name: "test_account_old", reason: "Previous compromised identity key" },
];

export const searchUsers: SearchUser[] = [
  { id: "u1", name: "Alex Johnson", email: "alex.j@network.internal", sent: false },
  { id: "u2", name: "Jordan Smith", email: "jsmith92@protocol.xyz", sent: false },
  { id: "u3", name: "Morgan Vance", email: "mvance@system.com", sent: true },
  { id: "u4", name: "Riley Cooper", email: "r.cooper@cloud.net", sent: false },
];

export const timeline = [
  { label: "Ciphertext retention", value: "Delete after delivery or max 7 days" },
  { label: "Replay window", value: "Conversation counter + de-dup table" },
  { label: "Transport", value: "TLS required for all client-server traffic" },
  { label: "Key policy", value: "Warn on key change, require manual re-verify" },
];
