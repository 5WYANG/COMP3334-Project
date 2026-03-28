"use client";

import {
  useCallback,
  createContext,
  ReactNode,
  useEffect,
  useContext,
  useMemo,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  type BlockedUserItem,
  type ContactItem,
  conversations as baseConversations,
  messages as baseAliceMessages,
  type SearchUser,
} from "@/lib/mock-data";
import {
  decryptForContact,
  encryptForContact,
  generateIdentityKeyPair,
  getStoredIdentityKeyPair,
  saveStoredIdentityKeyPair,
  type StoredIdentityKeyPair,
} from "@/lib/e2ee";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000/api";
const WS_BASE_URL = process.env.NEXT_PUBLIC_WS_BASE_URL ?? "ws://localhost:4000/ws";

function getSessionItem(key: string) {
  if (typeof window === "undefined") {
    return "";
  }

  return window.sessionStorage.getItem(key) ?? "";
}

function setSessionItem(key: string, value: string) {
  if (typeof window === "undefined") {
    return;
  }

  window.sessionStorage.setItem(key, value);
}

function removeSessionItem(key: string) {
  if (typeof window === "undefined") {
    return;
  }

  window.sessionStorage.removeItem(key);
}

function validatePasswordPolicy(password: string) {
  if (password.length < 10 || password.length > 128) {
    return "Password must be between 10 and 128 characters.";
  }

  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
    return "Password must include uppercase, lowercase, and numeric characters.";
  }

  return "";
}

type ConversationMessage = {
  id: string;
  direction: "incoming" | "outgoing";
  body: string;
  time: string;
  status?: string;
};

type ConversationMeta = {
  conversationId: number;
  contactId: string;
  contactName: string;
  updatedAt: string;
  unreadCount: number;
};

type ApiMessageRow = {
  id: number;
  sender_id: number;
  ciphertext: string;
  nonce: string;
  aad_metadata?: Record<string, unknown> | null;
  delivery_status: string;
  sent_at: string | null;
  created_at: string;
};

type ContactKeyRecord = {
  publicKey: string;
  fingerprint: string;
};

type AppStateContextValue = {
  profileName: string;
  registeredIdentifier: string;
  otpSetupSecret: string;
  otpEnabled: boolean;
  otpMethodLabel: string;
  isAuthenticated: boolean;
  otpChallengeActive: boolean;
  contacts: ContactItem[];
  blockedUsers: BlockedUserItem[];
  incomingRequests: { id: string; name: string; requestedAt: string; senderId: string }[];
  outgoingRequests: { id: string; name: string; requestedAt: string; receiverId: string }[];
  searchUsers: SearchUser[];
  verifiedMap: Record<string, boolean>;
  keyChangedMap: Record<string, boolean>;
  ttlMap: Record<string, string>;
  messagesByConversation: Record<string, ConversationMessage[]>;
  hasMoreMessagesMap: Record<string, boolean>;
  conversationMetaMap: Record<string, ConversationMeta>;
  selectedConversationId: string;
  setSelectedConversationId: (conversationId: string) => void;
  registerAccount: (identifier: string, password: string) => Promise<{ ok: boolean; message: string }>;
  updatePassword: (currentPassword: string, nextPassword: string, confirmPassword: string) => { ok: boolean; message: string };
  updateOtpPreferences: (enabled: boolean, method: "email" | "authenticator") => { ok: boolean; message: string };
  beginLogin: (identifier: string, password: string) => Promise<{ ok: boolean; message: string }>;
  verifyOtp: (code: string) => Promise<{ ok: boolean; message: string }>;
  resendOtp: () => string;
  logoutCurrentSession: () => Promise<void>;
  expireSession: () => void;
  saveConversationTtl: (conversationId: string, ttl: string) => void;
  continueAfterKeyWarning: (conversationId: string) => void;
  searchDirectory: (query: string) => Promise<SearchUser[]>;
  sendFriendRequest: (userId: string) => Promise<void>;
  acceptRequest: (requestId: string) => Promise<void>;
  declineRequest: (requestId: string) => Promise<void>;
  cancelOutgoingRequest: (requestId: string) => Promise<void>;
  toggleVerify: (contactId: string) => Promise<void>;
  removeFriend: (contactId: string) => Promise<void>;
  blockContact: (contactId: string) => Promise<void>;
  unblockUser: (blockId: string) => Promise<void>;
  sendMessage: (conversationId: string, body: string, queued?: boolean) => void;
  loadOlderMessages: (conversationId: string) => Promise<void>;
  isBlockedConversation: (conversationId: string) => boolean;
};

const AppStateContext = createContext<AppStateContextValue | null>(null);

const baseMessages: Record<string, ConversationMessage[]> = {
  alice: baseAliceMessages,
  brian: [
    {
      id: "b1",
      direction: "incoming",
      body: "Recipient is currently offline. The queued ciphertext will be delivered once the client reconnects.",
      time: "12:02",
    },
    {
      id: "b2",
      direction: "outgoing",
      body: "Acknowledged. The server queue should delete ciphertext after delivery or retention timeout.",
      time: "12:10",
      status: "Queued",
    },
  ],
  charlie: [
    {
      id: "c1",
      direction: "incoming",
      body: "Identity key was reissued on a new client install.",
      time: "Yesterday",
    },
    {
      id: "c2",
      direction: "outgoing",
      body: "Messaging paused pending manual re-verification.",
      time: "Yesterday",
      status: "Sent",
    },
  ],
};

function titleCaseName(rawName: string) {
  return rawName.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

function fallbackFingerprintFromId(id: string) {
  const source = id.toUpperCase().replace(/[^A-Z0-9]/g, "").padEnd(12, "X").slice(0, 12);
  return `${source.slice(0, 4)}-${source.slice(4, 8)}-${source.slice(8, 12)}-SAFE`;
}

function formatMessageTime(value?: string | null) {
  if (!value) {
    return "Now";
  }

  return new Date(value).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function buildClientMessageId(conversationId: string) {
  return `${conversationId}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeContactRow(contact: {
  contact_user_id: number;
  contact_username: string;
  verified: boolean | number;
  key_changed?: boolean | number;
}, fingerprint?: string) {
  return {
    id: String(contact.contact_user_id),
    name: contact.contact_username,
    fingerprint: fingerprint ?? fallbackFingerprintFromId(String(contact.contact_user_id)),
    verified: Boolean(contact.verified),
    lastSeen: Boolean(contact.key_changed) ? "Key changed recently" : "Secure contact",
    status: "Friend",
  } satisfies ContactItem;
}

function normalizeMessageStatus(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function coerceAadMetadata(value: unknown) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }

  return {};
}

async function decryptConversationBody({
  message,
  contactPublicKey,
  localIdentityKey,
}: {
  message: ApiMessageRow;
  contactPublicKey?: string;
  localIdentityKey: StoredIdentityKeyPair | null;
}) {
  const aadMetadata = coerceAadMetadata(message.aad_metadata);
  if (aadMetadata.e2eeVersion !== 1) {
    return message.ciphertext;
  }

  if (!localIdentityKey || !contactPublicKey) {
    return "[Encrypted message unavailable]";
  }

  try {
    return await decryptForContact({
      ciphertext: message.ciphertext,
      nonce: message.nonce,
      receiverPrivateKey: localIdentityKey.privateKey,
      senderPublicKey: contactPublicKey,
      aad: aadMetadata,
    });
  } catch {
    return "[Unable to decrypt message]";
  }
}

async function mapApiMessageToConversationMessage({
  message,
  authUserId,
  contactPublicKey,
  localIdentityKey,
}: {
  message: ApiMessageRow;
  authUserId: number | null;
  contactPublicKey?: string;
  localIdentityKey: StoredIdentityKeyPair | null;
}) {
  return {
    id: String(message.id),
    direction: Number(message.sender_id) === Number(authUserId) ? "outgoing" : "incoming",
    body: await decryptConversationBody({
      message,
      contactPublicKey,
      localIdentityKey,
    }),
    time: formatMessageTime(message.sent_at ?? message.created_at),
    status:
      Number(message.sender_id) === Number(authUserId)
        ? normalizeMessageStatus(message.delivery_status)
        : undefined,
  } satisfies ConversationMessage;
}

function normalizeBlockedRow(contact: {
  contact_user_id: number;
  contact_username: string;
}) {
  return {
    id: String(contact.contact_user_id),
    name: contact.contact_username,
    reason: "Blocked from secure contacts",
  } satisfies BlockedUserItem;
}

function normalizeIncomingRequestRow(request: {
  id: number;
  sender_id: number;
  sender_username: string;
  created_at: string;
}) {
  return {
    id: String(request.id),
    name: request.sender_username,
    requestedAt: new Date(request.created_at).toLocaleString(),
    senderId: String(request.sender_id),
  };
}

function normalizeOutgoingRequestRow(request: {
  id: number;
  receiver_id: number;
  receiver_username: string;
  created_at: string;
}) {
  return {
    id: String(request.id),
    name: request.receiver_username,
    requestedAt: new Date(request.created_at).toLocaleString(),
    receiverId: String(request.receiver_id),
  };
}

function normalizeSearchUser(user: {
  id: number;
  username: string;
  email: string;
}): SearchUser {
  return {
    id: String(user.id),
    name: titleCaseName(user.username.replace(/[._-]+/g, " ")),
    email: user.email,
    sent: false,
  };
}

function normalizeRegistrationInput(identifier: string) {
  const trimmed = identifier.trim();
  if (trimmed.includes("@")) {
    const localPart = trimmed.split("@")[0] || "secureuser";
    return {
      username: localPart.replace(/[^a-zA-Z0-9._-]/g, "_"),
      email: trimmed,
      profileName: titleCaseName(localPart.replace(/[._-]+/g, " ")),
    };
  }

  return {
    username: trimmed,
    email: `${trimmed.toLowerCase()}@securecomm.local`,
    profileName: titleCaseName(trimmed.replace(/[._-]+/g, " ")),
  };
}

async function apiRequest<T>(path: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });
  const payload = await response.json().catch(() => ({ ok: false, message: "Unexpected server response." }));

  if (!response.ok) {
    const message =
      typeof payload?.message === "string" ? payload.message : "Request failed. Please try again.";
    throw new Error(message);
  }

  return payload as T;
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [profileName, setProfileName] = useState(() =>
    typeof window === "undefined"
      ? "Alexander Pierce"
      : window.localStorage.getItem("securecomm.profileName") ?? "Alexander Pierce",
  );
  const [registeredIdentifier, setRegisteredIdentifier] = useState(() =>
    typeof window === "undefined"
      ? "operator_01@securecomm.local"
      : window.localStorage.getItem("securecomm.identifier") ?? "operator_01@securecomm.local",
  );
  const [registeredPassword, setRegisteredPassword] = useState("securepass123");
  const [authUserId, setAuthUserId] = useState<number | null>(() =>
    typeof window === "undefined" ? null : Number(getSessionItem("securecomm.authUserId") || "") || null,
  );
  const [authToken, setAuthToken] = useState(() => (typeof window === "undefined" ? "" : getSessionItem("securecomm.authToken")));
  const [authHydrated] = useState(true);
  const [otpSetupSecret, setOtpSetupSecret] = useState("");
  const [otpEnabled, setOtpEnabled] = useState(true);
  const [otpMethodLabel, setOtpMethodLabel] = useState("Authenticator App");
  const [pendingOtpIdentifier, setPendingOtpIdentifier] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(() =>
    typeof window !== "undefined" && Boolean(getSessionItem("securecomm.authToken")),
  );
  const [ttlMap, setTtlMap] = useState<Record<string, string>>({
    alice: "10 minutes",
    brian: "No expiry",
    charlie: "No expiry",
  });
  const [keyChangedMap, setKeyChangedMap] = useState<Record<string, boolean>>({
    alice: false,
    brian: false,
    charlie: true,
  });
  const [contacts, setContacts] = useState<ContactItem[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<Array<{ id: string; name: string; requestedAt: string; senderId: string }>>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<Array<{ id: string; name: string; requestedAt: string; receiverId: string }>>([]);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUserItem[]>([]);
  const [searchUsers, setSearchUsers] = useState<SearchUser[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState("");
  const [messagesByConversation, setMessagesByConversation] = useState(baseMessages);
  const [hasMoreMessagesMap, setHasMoreMessagesMap] = useState<Record<string, boolean>>({});
  const [conversationMetaMap, setConversationMetaMap] = useState<Record<string, ConversationMeta>>({});
  const [verifiedMap, setVerifiedMap] = useState<Record<string, boolean>>({});
  const [contactKeyMap, setContactKeyMap] = useState<Record<string, ContactKeyRecord>>({});
  const [localIdentityKey, setLocalIdentityKey] = useState<StoredIdentityKeyPair | null>(null);

  const otpChallengeActive = pendingOtpIdentifier.length > 0;

  useEffect(() => {
    if (authToken) {
      setSessionItem("securecomm.authToken", authToken);
    } else {
      removeSessionItem("securecomm.authToken");
    }
  }, [authToken]);

  useEffect(() => {
    if (authUserId) {
      setSessionItem("securecomm.authUserId", String(authUserId));
    } else {
      removeSessionItem("securecomm.authUserId");
    }
  }, [authUserId]);

  useEffect(() => {
    window.localStorage.setItem("securecomm.identifier", registeredIdentifier);
  }, [registeredIdentifier]);

  useEffect(() => {
    window.localStorage.setItem("securecomm.profileName", profileName);
  }, [profileName]);

  useEffect(() => {
    const protectedPrefixes = [
      "/chat",
      "/contacts",
      "/add-contact",
      "/friend-requests",
      "/blocked-users",
      "/settings",
      "/message-expiration",
      "/key-change-warning",
      "/security",
    ];

    if (!authHydrated) {
      return;
    }

    if (protectedPrefixes.some((prefix) => pathname.startsWith(prefix)) && !isAuthenticated) {
      router.replace("/login");
    }
  }, [authHydrated, isAuthenticated, pathname, router]);

  const ensureLocalIdentityKey = useCallback(async (token = authToken, userId = authUserId) => {
    if (!token || !userId) {
      return null;
    }

    const existingIdentity = await getStoredIdentityKeyPair(userId);
    const identity = existingIdentity ?? (await generateIdentityKeyPair(userId));
    if (!existingIdentity) {
      await saveStoredIdentityKeyPair(identity);
    }

    const payload = await apiRequest<{
      data: {
        public_key: string;
        fingerprint: string;
      };
    }>("/messaging/identity-keys", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        publicKey: identity.publicKey,
      }),
    });

    const nextIdentity = {
      ...identity,
      fingerprint: payload.data.fingerprint,
    };
    await saveStoredIdentityKeyPair(nextIdentity);
    setLocalIdentityKey(nextIdentity);
    return nextIdentity;
  }, [authToken, authUserId]);

  const refreshContactKeys = useCallback(async (nextContacts: ContactItem[], token?: string) => {
    const effectiveToken = token ?? authToken;
    if (!effectiveToken || nextContacts.length === 0) {
      setContactKeyMap({});
      return nextContacts;
    }

    const entries = await Promise.all(
      nextContacts.map(async (contact) => {
        try {
          const payload = await apiRequest<{
            data: {
              public_key: string;
              fingerprint: string;
            };
          }>(`/messaging/identity-keys/${contact.id}`, {
            headers: { Authorization: `Bearer ${effectiveToken}` },
          });

          return [
            contact.id,
            {
              publicKey: payload.data.public_key,
              fingerprint: payload.data.fingerprint,
            },
          ] as const;
        } catch {
          return null;
        }
      }),
    );

    const nextContactKeys = Object.fromEntries(entries.filter(Boolean) as [string, ContactKeyRecord][]);
    setContactKeyMap(nextContactKeys);

    return nextContacts.map((contact) => ({
      ...contact,
      fingerprint: nextContactKeys[contact.id]?.fingerprint ?? contact.fingerprint,
    }));
  }, [authToken]);

  const refreshContactsData = useCallback(async (token = authToken) => {
    if (!token) {
      return;
    }

    const [contactsPayload, requestsPayload, blockedPayload] = await Promise.all([
      apiRequest<{
        data: Array<{
          contact_user_id: number;
          contact_username: string;
          verified: boolean | number;
          key_changed: boolean | number;
        }>;
      }>("/contacts", {
        headers: { Authorization: `Bearer ${token}` },
      }),
      apiRequest<{
        data: {
          incoming: Array<{
            id: number;
            sender_id: number;
            sender_username: string;
            created_at: string;
          }>;
          outgoing: Array<{
            id: number;
            receiver_id: number;
            receiver_username: string;
            created_at: string;
          }>;
        };
      }>("/contacts/friend-requests", {
        headers: { Authorization: `Bearer ${token}` },
      }),
      apiRequest<{
        data: Array<{
          contact_user_id: number;
          contact_username: string;
        }>;
      }>("/contacts/blocked", {
        headers: { Authorization: `Bearer ${token}` },
      }),
    ]);

    const baseContactRows = contactsPayload.data.map((contact) => normalizeContactRow(contact));
    const nextContacts = await refreshContactKeys(baseContactRows, token);
    setContacts(nextContacts);
    setVerifiedMap(Object.fromEntries(nextContacts.map((contact) => [contact.id, contact.verified])));
    setKeyChangedMap(
      Object.fromEntries(
        contactsPayload.data.map((contact) => [String(contact.contact_user_id), Boolean(contact.key_changed)]),
      ),
    );
    setIncomingRequests(requestsPayload.data.incoming.map(normalizeIncomingRequestRow));
    setOutgoingRequests(requestsPayload.data.outgoing.map(normalizeOutgoingRequestRow));
    setBlockedUsers(blockedPayload.data.map(normalizeBlockedRow));
    setSelectedConversationId((current) => {
      if (current && nextContacts.some((contact) => contact.id === current)) {
        return current;
      }
      return nextContacts[0]?.id ?? "";
    });
  }, [authToken, refreshContactKeys]);

  const refreshConversations = useCallback(async (token = authToken) => {
    if (!token || !authUserId) {
      return;
    }

    const payload = await apiRequest<{
      data: Array<{
        id: number;
        user_a_id: number;
        user_b_id: number;
        user_a_username: string;
        user_b_username: string;
        updated_at: string;
        unread_count: number;
      }>;
    }>("/messaging/conversations", {
      headers: { Authorization: `Bearer ${token}` },
    });

    const nextMeta = Object.fromEntries(
      payload.data.map((conversation) => {
        const isUserA = Number(conversation.user_a_id) === Number(authUserId);
        const otherId = String(isUserA ? conversation.user_b_id : conversation.user_a_id);
        const otherName = isUserA ? conversation.user_b_username : conversation.user_a_username;
        return [
          otherId,
          {
            conversationId: conversation.id,
            contactId: otherId,
            contactName: otherName,
            updatedAt: conversation.updated_at,
            unreadCount: Number(conversation.unread_count || 0),
          },
        ];
      }),
    );

    setConversationMetaMap(nextMeta);
  }, [authToken, authUserId]);

  const loadConversationMessages = useCallback(async (
    contactId: string,
    token = authToken,
    options?: { beforeMessageId?: string; appendOlder?: boolean },
  ) => {
    const meta = conversationMetaMap[contactId];
    if (!token || !meta) {
      return;
    }

    const payload = await apiRequest<{
      data: {
        items: ApiMessageRow[];
        hasMore: boolean;
        nextCursor: number | null;
      };
    }>(`/messaging/messages/${meta.conversationId}?limit=20${options?.beforeMessageId ? `&beforeMessageId=${encodeURIComponent(options.beforeMessageId)}` : ""}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const nextMessages = await Promise.all(
      payload.data.items.map((message) =>
        mapApiMessageToConversationMessage({
          message,
          authUserId,
          contactPublicKey: contactKeyMap[contactId]?.publicKey,
          localIdentityKey,
        }),
      ),
    );

    setMessagesByConversation((current) => ({
      ...current,
      [contactId]: options?.appendOlder
        ? [...nextMessages, ...(current[contactId] ?? [])]
        : nextMessages,
    }));
    setHasMoreMessagesMap((current) => ({
      ...current,
      [contactId]: payload.data.hasMore,
    }));

    const undeliveredIncomingIds = payload.data.items
      .filter(
        (message) =>
          Number(message.sender_id) !== Number(authUserId) && message.delivery_status !== "delivered",
      )
      .map((message) => message.id);

    if (undeliveredIncomingIds.length > 0) {
      await Promise.all(
        undeliveredIncomingIds.map((messageId) =>
          apiRequest(`/messaging/messages/${messageId}/delivered`, {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => null),
        ),
      );
    }
    await refreshConversations(token);
  }, [authToken, authUserId, contactKeyMap, conversationMetaMap, localIdentityKey, refreshConversations]);

  const loadOlderMessages = useCallback(async (contactId: string) => {
    const currentMessages = messagesByConversation[contactId] ?? [];
    const oldestMessageId = currentMessages[0]?.id;
    if (!oldestMessageId) {
      return;
    }

    await loadConversationMessages(contactId, authToken, {
      beforeMessageId: oldestMessageId,
      appendOlder: true,
    });
  }, [authToken, loadConversationMessages, messagesByConversation]);

  useEffect(() => {
    if (authToken) {
      queueMicrotask(() => {
        void refreshContactsData(authToken);
      });
    }
  }, [authToken, refreshContactsData]);

  useEffect(() => {
    if (authToken && authUserId) {
      queueMicrotask(() => {
        void ensureLocalIdentityKey(authToken, authUserId);
        void refreshConversations(authToken);
      });
    }
  }, [authToken, authUserId, ensureLocalIdentityKey, refreshConversations]);

  useEffect(() => {
    if (
      authToken &&
      selectedConversationId &&
      conversationMetaMap[selectedConversationId] &&
      localIdentityKey
    ) {
      queueMicrotask(() => {
        void loadConversationMessages(selectedConversationId, authToken);
      });
    }
  }, [
    authToken,
    contactKeyMap,
    conversationMetaMap,
    loadConversationMessages,
    localIdentityKey,
    selectedConversationId,
  ]);

  useEffect(() => {
    if (!authToken || !authUserId) {
      return;
    }

    const socket = new WebSocket(`${WS_BASE_URL}?token=${encodeURIComponent(authToken)}`);

    socket.onmessage = (event) => {
      void (async () => {
        try {
          const message = JSON.parse(event.data) as {
            type: string;
            payload: Record<string, unknown>;
          };

          if (message.type === "session:ready") {
            await refreshContactsData();
            await refreshConversations();
            if (selectedConversationId) {
              await loadConversationMessages(selectedConversationId);
            }
          }

          if (message.type === "message:created") {
            const payload = message.payload as {
              senderId: number;
            };
            const contactId = String(payload.senderId);

            await loadConversationMessages(contactId);
            await refreshContactsData();
            await refreshConversations();
          }

          if (message.type === "message:queued-status") {
            const payload = message.payload as {
              id: number;
              conversationId: number;
              deliveryStatus: string;
            };
            const contactId = Object.values(conversationMetaMap).find(
              (meta) => meta.conversationId === Number(payload.conversationId),
            )?.contactId;

            if (contactId) {
              setMessagesByConversation((current) => ({
                ...current,
                [contactId]: (current[contactId] ?? []).map((item) =>
                  item.id === String(payload.id)
                    ? {
                        ...item,
                        status: normalizeMessageStatus(payload.deliveryStatus),
                      }
                    : item,
                ),
              }));
            }
          }

          if (message.type === "message:delivered") {
            const payload = message.payload as {
              messageId: number;
              conversationId: number;
            };
            const contactId = Object.values(conversationMetaMap).find(
              (meta) => meta.conversationId === Number(payload.conversationId),
            )?.contactId;

            if (contactId) {
              setMessagesByConversation((current) => ({
                ...current,
                [contactId]: (current[contactId] ?? []).map((item) =>
                  item.id === String(payload.messageId)
                    ? {
                        ...item,
                        status: "Delivered",
                      }
                    : item,
                ),
              }));
            }
          }

          if (message.type === "contact:key-changed") {
            const payload = message.payload as {
              contactUserId: number;
            };
            const contactId = String(payload.contactUserId);
            setKeyChangedMap((current) => ({ ...current, [contactId]: true }));
            setVerifiedMap((current) => ({ ...current, [contactId]: false }));
            await refreshContactsData();
            await refreshConversations();
          }
        } catch {
        }
      })();
    };

    return () => {
      socket.close();
    };
  }, [
    authToken,
    authUserId,
    conversationMetaMap,
    loadConversationMessages,
    refreshContactsData,
    refreshConversations,
    selectedConversationId,
  ]);

  async function registerAccount(identifier: string, password: string) {
    const normalized = normalizeRegistrationInput(identifier);

    try {
      const payload = await apiRequest<{
        ok: boolean;
        message: string;
        data: {
          user: {
            username: string;
            email: string;
          };
          otpBootstrapSecret: string;
        };
      }>("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          username: normalized.username,
          email: normalized.email,
          password,
        }),
      });

      setProfileName(normalized.profileName);
      setRegisteredIdentifier(payload.data.user.email);
      setRegisteredPassword(password);
      setOtpSetupSecret(payload.data.otpBootstrapSecret);
      setPendingOtpIdentifier("");
      setAuthToken("");
      setIsAuthenticated(false);

      return {
        ok: true,
        message: payload.message,
      };
    } catch (error) {
      return {
        ok: false,
        message: error instanceof Error ? error.message : "Registration failed. Please try again.",
      };
    }
  }

  function updatePassword(currentPassword: string, nextPassword: string, confirmPassword: string) {
    if (!currentPassword || !nextPassword || !confirmPassword) {
      return { ok: false, message: "Fill in the current password, new password, and confirmation." };
    }

    if (currentPassword !== registeredPassword) {
      return { ok: false, message: "Current password is incorrect for this account." };
    }

    const passwordPolicyMessage = validatePasswordPolicy(nextPassword);
    if (passwordPolicyMessage) {
      return { ok: false, message: passwordPolicyMessage };
    }

    if (nextPassword !== confirmPassword) {
      return { ok: false, message: "New password and confirmation do not match." };
    }

    setRegisteredPassword(nextPassword);
    return { ok: true, message: "Password updated for this account." };
  }

  function updateOtpPreferences(enabled: boolean, method: "email" | "authenticator") {
    if (!enabled) {
      setOtpEnabled(true);
      return {
        ok: false,
        message: "OTP is required by the project. You can change the delivery method, but not disable OTP.",
      };
    }

    if (method !== "authenticator") {
      setOtpEnabled(true);
      setOtpMethodLabel("Authenticator App");
      return {
        ok: false,
        message: "The backend currently supports TOTP authenticator login only. Keep Authenticator App selected.",
      };
    }

    setOtpEnabled(true);
    setOtpMethodLabel("Authenticator App");

    return {
      ok: true,
      message: "OTP configuration saved. Authenticator app will be required at login.",
    };
  }

  async function beginLogin(identifier: string, password: string) {
    try {
      const payload = await apiRequest<{ ok: boolean; message: string }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ identifier, password }),
      });

      setPendingOtpIdentifier(identifier);
      setRegisteredIdentifier(identifier);
      setRegisteredPassword(password);
      setAuthToken("");
      setIsAuthenticated(false);

      return {
        ok: true,
        message: payload.message,
      };
    } catch (error) {
      return {
        ok: false,
        message: error instanceof Error ? error.message : "Login failed. Please try again.",
      };
    }
  }

  async function verifyOtp(code: string) {
    if (!otpChallengeActive) {
      return { ok: false, message: "Start from login before entering an OTP code." };
    }

    try {
      const payload = await apiRequest<{
        ok: boolean;
        message: string;
        data: {
          token: string;
          user: {
            id: number;
            username: string;
            email: string;
          };
        };
      }>("/auth/verify-otp", {
        method: "POST",
        body: JSON.stringify({
          identifier: pendingOtpIdentifier,
          otp: code,
        }),
      });

      setPendingOtpIdentifier("");
      setAuthUserId(payload.data.user.id);
      setAuthToken(payload.data.token);
      setRegisteredIdentifier(payload.data.user.email);
      setProfileName(titleCaseName(payload.data.user.username.replace(/[._-]+/g, " ")));
      setIsAuthenticated(true);
      setOtpSetupSecret("");

      return { ok: true, message: payload.message };
    } catch (error) {
      return {
        ok: false,
        message: error instanceof Error ? error.message : "OTP verification failed. Please try again.",
      };
    }
  }

  function resendOtp() {
    return "Open your authenticator app and enter the currently active 6-digit TOTP code. Codes rotate every 30 seconds.";
  }

  async function logoutCurrentSession() {
    const token = authToken;
    if (token) {
      try {
        await apiRequest("/auth/logout", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      } catch {
      }
    }

    setContacts([]);
    setIncomingRequests([]);
    setOutgoingRequests([]);
    setBlockedUsers([]);
    setSearchUsers([]);
    setSelectedConversationId("");
    setConversationMetaMap({});
    setHasMoreMessagesMap({});
    setVerifiedMap({});
    setContactKeyMap({});
    setLocalIdentityKey(null);
    setAuthUserId(null);
    setAuthToken("");
    setIsAuthenticated(false);
    setPendingOtpIdentifier("");
    setOtpSetupSecret("");
  }

  function expireSession() {
    setContacts([]);
    setIncomingRequests([]);
    setOutgoingRequests([]);
    setBlockedUsers([]);
    setSearchUsers([]);
    setSelectedConversationId("");
    setConversationMetaMap({});
    setHasMoreMessagesMap({});
    setVerifiedMap({});
    setContactKeyMap({});
    setLocalIdentityKey(null);
    setAuthUserId(null);
    setAuthToken("");
    setIsAuthenticated(false);
    setPendingOtpIdentifier("");
    setOtpSetupSecret("");
  }

  function saveConversationTtl(conversationId: string, ttl: string) {
    setTtlMap((current) => ({ ...current, [conversationId]: ttl }));
  }

  function continueAfterKeyWarning(conversationId: string) {
    setKeyChangedMap((current) => ({ ...current, [conversationId]: false }));
    setVerifiedMap((current) => ({ ...current, [conversationId]: false }));
  }

  async function searchDirectory(query: string) {
    if (!authToken) {
      return [];
    }

    const trimmed = query.trim();
    if (!trimmed) {
      setSearchUsers([]);
      return [];
    }

    const payload = await apiRequest<{
      data: Array<{ id: number; username: string; email: string }>;
    }>(`/contacts/search?q=${encodeURIComponent(trimmed)}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    const outgoingTargets = new Set(
      outgoingRequests.map((request) => ("receiverId" in request ? request.receiverId : "")),
    );
    const nextUsers = payload.data.map((user) => {
      const normalized = normalizeSearchUser(user);
      return {
        ...normalized,
        sent: outgoingTargets.has(String(user.id)),
      };
    });
    setSearchUsers(nextUsers);
    return nextUsers;
  }

  async function sendFriendRequest(userId: string) {
    const user = searchUsers.find((item) => item.id === userId);
    if (!user || user.sent || !authToken) {
      return;
    }

    await apiRequest("/contacts/friend-requests", {
      method: "POST",
      headers: { Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({ receiverIdentifier: user.email }),
    });

    await refreshContactsData();
    setSearchUsers((current) =>
      current.map((item) => (item.id === userId ? { ...item, sent: true } : item)),
    );
  }

  async function acceptRequest(requestId: string) {
    if (!authToken) {
      return;
    }

    await apiRequest(`/contacts/friend-requests/${requestId}/accept`, {
      method: "POST",
      headers: { Authorization: `Bearer ${authToken}` },
    });
    await refreshContactsData();
  }

  async function declineRequest(requestId: string) {
    if (!authToken) {
      return;
    }

    await apiRequest(`/contacts/friend-requests/${requestId}/decline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${authToken}` },
    });
    await refreshContactsData();
  }

  async function cancelOutgoingRequest(requestId: string) {
    if (!authToken) {
      return;
    }

    await apiRequest(`/contacts/friend-requests/${requestId}/cancel`, {
      method: "POST",
      headers: { Authorization: `Bearer ${authToken}` },
    });
    await refreshContactsData();
    setSearchUsers((current) =>
      current.map((item) => {
        const request = outgoingRequests.find((entry) => entry.id === requestId);
        return request && item.name.toLowerCase() === request.name.toLowerCase()
          ? { ...item, sent: false }
          : item;
      }),
    );
  }

  async function toggleVerify(contactId: string) {
    if (!authToken) {
      return;
    }

    await apiRequest(`/contacts/${contactId}/verify`, {
      method: "POST",
      headers: { Authorization: `Bearer ${authToken}` },
    });
    await refreshContactsData();
  }

  async function removeFriend(contactId: string) {
    if (!authToken) {
      return;
    }

    await apiRequest(`/contacts/${contactId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${authToken}` },
    });
    await refreshContactsData();
  }

  async function blockContact(contactId: string) {
    if (!authToken) {
      return;
    }

    await apiRequest("/contacts/block", {
      method: "POST",
      headers: { Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({ contactUserId: Number(contactId) }),
    });
    await refreshContactsData();
  }

  async function unblockUser(blockId: string) {
    if (!authToken) {
      return;
    }

    await apiRequest(`/contacts/${blockId}/unblock`, {
      method: "POST",
      headers: { Authorization: `Bearer ${authToken}` },
    });
    await refreshContactsData();
  }

  function sendMessage(conversationId: string, body: string) {
    void (async () => {
      const targetContact = contacts.find((contact) => contact.id === conversationId);
      const targetKey = contactKeyMap[conversationId];
      if (!authToken || !targetContact || !localIdentityKey || !targetKey || !authUserId) {
        return;
      }

      const ttlLabel = ttlMap[conversationId] ?? "No expiry";
      const aadMetadata = {
        e2eeVersion: 1,
        contactId: conversationId,
        ttl: ttlLabel,
        senderUserId: authUserId,
        receiverUserId: Number(conversationId),
        senderFingerprint: localIdentityKey.fingerprint,
        receiverFingerprint: targetKey.fingerprint,
      };
      const encrypted = await encryptForContact({
        plaintext: body,
        senderPrivateKey: localIdentityKey.privateKey,
        receiverPublicKey: targetKey.publicKey,
        aad: aadMetadata,
      });

      await apiRequest("/messaging/messages", {
        method: "POST",
        headers: { Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({
          receiverIdentifier: targetContact.name,
          clientMessageId: buildClientMessageId(conversationId),
          ciphertext: encrypted.ciphertext,
          nonce: encrypted.nonce,
          aadMetadata,
          ttlSeconds:
            ttlLabel === "10 minutes"
              ? 600
              : ttlLabel === "30 seconds"
                ? 30
                : null,
        }),
      });

      await refreshConversations();
      await loadConversationMessages(conversationId);
    })();
  }

  function isBlockedConversation(conversationId: string) {
    return blockedUsers.some((user) => user.id === conversationId);
  }

  const value: AppStateContextValue = {
    profileName,
    registeredIdentifier,
    otpSetupSecret,
    otpEnabled,
    otpMethodLabel,
    isAuthenticated,
    otpChallengeActive,
    contacts,
    blockedUsers,
    incomingRequests,
    outgoingRequests,
    searchUsers,
    verifiedMap,
    keyChangedMap,
    ttlMap,
    messagesByConversation,
    hasMoreMessagesMap,
    conversationMetaMap,
    selectedConversationId,
    setSelectedConversationId,
    registerAccount,
    updatePassword,
    updateOtpPreferences,
    beginLogin,
    verifyOtp,
    resendOtp,
    logoutCurrentSession,
    expireSession,
    saveConversationTtl,
    continueAfterKeyWarning,
    searchDirectory,
    sendFriendRequest,
    acceptRequest,
    declineRequest,
    cancelOutgoingRequest,
    toggleVerify,
    removeFriend,
    blockContact,
    unblockUser,
    sendMessage,
    loadOlderMessages,
    isBlockedConversation,
  };

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (!context) {
    throw new Error("useAppState must be used within AppStateProvider");
  }
  return context;
}

export function useConversationList() {
  const {
    contacts,
    blockedUsers,
    verifiedMap,
    messagesByConversation,
    ttlMap,
    keyChangedMap,
    conversationMetaMap,
  } = useAppState();

  return useMemo(() => {
    return contacts.map((contact) => {
      const base = baseConversations.find((conversation) => conversation.id === contact.id);
      const liveMeta = conversationMetaMap[contact.id];
      const conversationMessages = messagesByConversation[contact.id] ?? [];
      const preview = keyChangedMap[contact.id]
        ? "Identity key changed. Re-verification required."
        : conversationMessages.at(-1)?.body ??
          (ttlMap[contact.id] && ttlMap[contact.id] !== "No expiry"
            ? `TTL set to ${ttlMap[contact.id]}. Last message delivered.`
            : base?.preview ?? "No recent messages.");
      const time =
        conversationMessages.at(-1)?.time ??
        (liveMeta
          ? new Date(liveMeta.updatedAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })
          : base?.time ?? "Now");

      return {
        id: contact.id,
        name: contact.name,
        preview,
        time,
        unread: liveMeta?.unreadCount ?? 0,
        status: base?.status ?? "online",
        verified: verifiedMap[contact.id] ?? contact.verified,
        queued: conversationMessages.at(-1)?.status === "Queued" || (base?.queued ?? false),
        keyChanged: keyChangedMap[contact.id] ?? false,
        blocked: blockedUsers.some((user) => user.id === contact.id),
      };
    });
  }, [blockedUsers, contacts, conversationMetaMap, keyChangedMap, messagesByConversation, ttlMap, verifiedMap]);
}

export function getContactDisplayName(name: string) {
  return titleCaseName(name);
}
