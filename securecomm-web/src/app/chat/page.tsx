"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { AppLayout } from "@/components/layouts";
import {
  useAppState,
  useConversationList,
} from "@/components/app-state";
import { timeline } from "@/lib/mock-data";

type SidebarFilter = "all" | "unread" | "archived" | "logs";

export default function ChatPage() {
  const {
    selectedConversationId,
    setSelectedConversationId,
    contacts,
    verifiedMap,
    keyChangedMap,
    ttlMap,
    toggleVerify,
    messagesByConversation,
    hasMoreMessagesMap,
    sendMessage,
    loadOlderMessages,
    blockContact,
  } = useAppState();
  const conversations = useConversationList();
  const [activeFilter, setActiveFilter] = useState<SidebarFilter>("all");
  const [draft, setDraft] = useState("");
  const [showOlder, setShowOlder] = useState(false);

  const filteredConversations = (() => {
    if (activeFilter === "unread") {
      return conversations.filter((conversation) => conversation.unread > 0);
    }

    if (activeFilter === "archived") {
      return conversations.filter((conversation) => conversation.unread === 0);
    }

    if (activeFilter === "logs") {
      return conversations.filter((conversation) => conversation.status === "offline");
    }

    return conversations;
  })();

  const selectedConversation =
    conversations.find((conversation) => conversation.id === selectedConversationId) ?? conversations[0];

  const selectedContact = selectedConversation
    ? contacts.find((contact) => contact.id === selectedConversation.id)
    : undefined;
  const selectedMessages = selectedConversation ? messagesByConversation[selectedConversation.id] ?? [] : [];
  const hasOlderMessages = selectedConversation ? hasMoreMessagesMap[selectedConversation.id] ?? false : false;
  const selectedVerified = selectedConversation ? verifiedMap[selectedConversation.id] ?? false : false;
  const selectedTtl = selectedConversation ? ttlMap[selectedConversation.id] ?? "No expiry" : "No expiry";
  const selectedKeyChanged = selectedConversation ? keyChangedMap[selectedConversation.id] ?? false : false;
  const canDirectMessage = Boolean(selectedConversation);

  function handleSendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!draft.trim() || !canDirectMessage || !selectedConversation) {
      return;
    }

    sendMessage(selectedConversation.id, draft.trim(), selectedConversation.status === "offline");
    setDraft("");
  }

  return (
    <AppLayout
      title="Chat Dashboard"
      description="Conversation list, message history, delivery status, unread counters, and security details."
    >
      <div className="flex h-[calc(100vh-180px)] w-full overflow-hidden border border-zinc-200 bg-white">
        <aside className="flex h-full w-80 shrink-0 flex-col border-r border-zinc-200 bg-white">
          <div className="border-b border-zinc-200 p-4">
            <h1 className="text-sm font-bold leading-none tracking-tight">COMM-ADMIN</h1>
            <p className="mt-1 text-xs font-medium uppercase tracking-widest text-muted">
              Secure Terminal
            </p>
          </div>
          <div className="space-y-1 p-2">
            {[
              { id: "all" as const, label: "All Chats", count: 12 },
              { id: "unread" as const, label: "Unread" },
              { id: "archived" as const, label: "Archived" },
              { id: "logs" as const, label: "System Logs" },
            ].map((item) => {
              const active = activeFilter === item.id;
              return (
                <button
                  className={`flex w-full items-center gap-3 rounded px-3 py-2 text-left text-sm font-medium ${
                    active ? "bg-zinc-100 text-black" : "text-muted hover:bg-zinc-50"
                  }`}
                  key={item.id}
                  onClick={() => setActiveFilter(item.id)}
                  type="button"
                >
                  <span>{item.label}</span>
                  {item.count ? (
                    <span className="ml-auto rounded bg-zinc-900 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {item.count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          <div className="mt-4 border-t border-zinc-100 px-4 py-2">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
              Active Conversations
            </h3>
          </div>
          <div className="flex-1 overflow-y-auto">
            {filteredConversations.length === 0 ? (
              <div className="px-4 py-10 text-center text-sm text-muted">
                {activeFilter === "unread"
                  ? "No unread conversations right now."
                  : activeFilter === "archived"
                    ? "No archived conversations are available."
                    : "No offline relay logs are available for this filter."}
              </div>
            ) : null}
            {filteredConversations.map((conversation) => (
              <button
                className={`w-full border-b border-zinc-100 px-4 py-4 text-left text-sm ${
                  selectedConversation?.id === conversation.id ? "bg-zinc-50" : "hover:bg-zinc-50"
                }`}
                key={conversation.id}
                onClick={() => {
                  setSelectedConversationId(conversation.id);
                  setShowOlder(false);
                }}
                type="button"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{conversation.name.toUpperCase()}</p>
                    <p className="mt-1 text-xs text-muted">{conversation.preview}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <span className="border border-zinc-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest">
                        {verifiedMap[conversation.id] ? "Verified" : "Not Verified"}
                      </span>
                      {conversation.queued ? (
                        <span className="border border-zinc-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-muted">
                          Queued Offline
                        </span>
                      ) : null}
                      {conversation.keyChanged ? (
                        <span className="border border-red-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-red-600">
                          Key Changed
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="text-right text-[10px]">
                    <p>{conversation.time}</p>
                    {conversation.unread > 0 ? (
                      <p className="mt-2 inline-block border border-black px-2 py-0.5 font-semibold">
                        {conversation.unread}
                      </p>
                    ) : null}
                  </div>
                </div>
              </button>
            ))}
          </div>
          <div className="border-t border-zinc-200 p-4">
            <div className="flex items-center gap-3">
              <div className="flex size-8 items-center justify-center rounded bg-zinc-900 text-[10px] font-bold text-white">
                OP
              </div>
              <div>
                <p className="text-xs font-bold">OPERATOR_01</p>
                <p className="mono text-[10px] uppercase tracking-tight text-muted">
                  Status: Online
                </p>
              </div>
            </div>
          </div>
        </aside>

        <section className="flex h-full min-h-[680px] flex-1 flex-col bg-white">
          {!selectedConversation ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center">
              <p className="text-sm font-bold uppercase tracking-widest text-zinc-400">
                No Active Conversations
              </p>
              <p className="max-w-md text-sm text-muted">
                Accept a friend request or open a contact from the contacts directory to start a
                new encrypted conversation.
              </p>
              <Link
                className="border border-black px-4 py-2 text-xs font-bold uppercase tracking-widest"
                href="/contacts"
              >
                Open Contacts
              </Link>
            </div>
          ) : (
            <>
          <div className="shrink-0 border-b border-zinc-200 px-6 py-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold">{selectedConversation.name.toUpperCase()}</h2>
                <span className="mono mt-1 inline-block border border-zinc-200 px-2 py-0.5 text-[10px] text-muted">
                  SECURE_CHANNEL_AES256
                </span>
              </div>
              <div className="text-xs uppercase tracking-widest text-muted">
                {selectedConversation.status === "offline" ? "Recipient Offline" : "Recipient Online"}
              </div>
            </div>
          </div>

          <div className="shrink-0 border-b border-zinc-100 bg-zinc-50 px-6 py-3 text-xs uppercase tracking-[0.08em] text-muted">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                  Status Display
                </p>
                <p className="mt-2 text-xs uppercase tracking-[0.08em] text-muted">
                  Direct messaging is enabled only for accepted contacts. Non-friends can send a
                  friend request, but not arbitrary chat messages.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center border border-zinc-200 bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-black">
                  {selectedVerified ? "Verified Contact" : "Not Verified"}
                </span>
                <span className="inline-flex items-center border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-muted">
                  {selectedConversation.status === "offline" ? "Offline Queue Active" : "Live Delivery"}
                </span>
                <span className="inline-flex items-center border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-muted">
                  TTL {selectedTtl}
                </span>
              </div>
            </div>
          </div>

          {selectedKeyChanged ? (
            <div className="shrink-0 border-b border-red-200 bg-red-50 px-6 py-3 text-sm text-red-700">
              Identity key changed for this contact. Re-verify before continuing sensitive
              communication.
              <Link className="ml-2 underline underline-offset-4" href="/key-change-warning">
                Review warning
              </Link>
            </div>
          ) : null}

          <div className="message-scroll min-h-0 flex-1 space-y-6 overflow-y-auto p-6">
            <div className="flex justify-center">
              <div className="flex flex-col items-center gap-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                  Secondary Action
                </p>
                <button
                  className="border border-zinc-200 px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-muted"
                  disabled={!selectedConversation || !hasOlderMessages}
                  onClick={() => {
                    if (!selectedConversation) {
                      return;
                    }
                    setShowOlder(true);
                    void loadOlderMessages(selectedConversation.id);
                  }}
                  type="button"
                >
                  {hasOlderMessages ? "Load Older Messages" : "No Older Messages"}
                </button>
              </div>
            </div>
            {showOlder ? (
              <div className="border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-muted">
                Older history batch loaded from the server with incremental pagination.
              </div>
            ) : null}
            <div className="flex justify-center">
              <span className="rounded bg-zinc-100 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-muted">
                May 24, 2024
              </span>
            </div>
            <div className="border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-muted">
              1 expired self-destruct message was removed from this conversation.
            </div>
            {selectedMessages.length === 0 ? (
              <div className="border border-zinc-200 bg-white px-4 py-8 text-center text-sm text-muted">
                No messages in this conversation yet. Start with a short encrypted hello.
              </div>
            ) : null}
            {selectedMessages.map((message) => (
              <div
                className={`max-w-[70%] ${message.direction === "outgoing" ? "ml-auto" : ""}`}
                key={message.id}
              >
                <div
                  className={`border px-4 py-3 text-sm leading-relaxed ${
                    message.direction === "outgoing"
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-zinc-100 text-zinc-800"
                  }`}
                >
                  {message.body}
                </div>
                <div className="mt-2 flex gap-2 px-1 text-[10px] uppercase tracking-[0.08em] text-muted">
                  <span>{message.time}</span>
                  {message.status ? <span>{message.status}</span> : null}
                </div>
              </div>
            ))}
          </div>

          <div className="shrink-0 border-t border-zinc-200 p-4">
            {!canDirectMessage ? (
              <div className="mb-3 border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                This contact is currently blocked. Messaging is disabled until unblocked.
              </div>
            ) : null}
            <div className="mb-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                Primary Action
              </p>
            </div>
            <form
              className="flex items-center gap-2 rounded border border-zinc-200 bg-zinc-50 px-3 py-2"
              onSubmit={handleSendMessage}
            >
              <button
                className="text-zinc-400"
                onClick={() => setDraft((current) => `${current}[attachment] `)}
                type="button"
              >
                +
              </button>
              <input
                className="min-w-0 flex-1 border-none bg-transparent px-0 py-0 text-sm outline-none"
                disabled={!canDirectMessage}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={
                  canDirectMessage ? "Enter encrypted command..." : "Messaging disabled"
                }
                type="text"
                value={draft}
              />
              <button
                className="flex min-w-[72px] items-center justify-center rounded bg-zinc-900 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
                disabled={!canDirectMessage || !draft.trim()}
                type="submit"
              >
                Send
              </button>
            </form>
          </div>
            </>
          )}
        </section>

        <aside className="flex h-full w-72 shrink-0 flex-col border-l border-zinc-200 bg-white">
          <div className="shrink-0 border-b border-zinc-100 p-6">
            <div className="border border-zinc-200 bg-zinc-50 p-5 text-center">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-400">
                Verification
              </p>
              <div className="mx-auto mt-4 mb-4 flex size-20 items-center justify-center rounded border border-zinc-200 bg-white text-zinc-300">
                FP
              </div>
              <h3 className="text-base font-bold">
                {selectedConversation ? selectedConversation.name.toUpperCase() : "NO CONTACT"}
              </h3>
              <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-500">
                Verify Contact Identity
              </p>
              <p className="mt-3 text-xs leading-5 text-muted">
                Compare this contact fingerprint with the value shown on the contact&apos;s trusted
                device before marking the identity as verified.
              </p>
              <div className="mt-4 border border-zinc-200 bg-white p-3 text-left">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                  Contact Fingerprint
                </p>
                <div className="mono break-all text-[11px] leading-relaxed text-black">
                  {selectedContact?.fingerprint ?? "Accept or open a contact to view the identity fingerprint."}
                </div>
              </div>
              <div className="mt-4 flex items-center justify-center gap-2">
                <button
                  className="border border-black bg-white px-4 py-1 text-xs font-bold uppercase tracking-widest"
                  disabled={!selectedConversation}
                  onClick={() => selectedConversation && toggleVerify(selectedConversation.id)}
                  type="button"
                >
                  {selectedVerified ? "Verified" : "Not Verified"}
                </button>
              </div>
            </div>
          </div>
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-6">
            <div>
              <h4 className="mb-3 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                Device Information
              </h4>
              <div className="space-y-3">
                {timeline.slice(0, 3).map((item) => (
                  <div className="flex items-center justify-between text-[11px]" key={item.label}>
                    <span className="text-muted">{item.label}</span>
                    <span className="mono text-black">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h4 className="mb-3 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                Delivery States
              </h4>
              <div className="space-y-2 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="text-muted">Queued</span>
                  <span className="mono text-black">Stored for offline relay</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted">Sent</span>
                  <span className="mono text-black">Submitted to server</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted">Delivered</span>
                  <span className="mono text-black">Recipient ack returned</span>
                </div>
              </div>
            </div>
            <div className="space-y-2 pt-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                Conversation Tools
              </p>
              <Link
                className="block w-full border border-zinc-200 py-2 text-center text-xs font-bold uppercase text-black"
                href="/message-expiration"
              >
                Adjust Message Expiration
              </Link>
            </div>
            <div className="space-y-2 pt-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                Primary Action
              </p>
              <button
                className="w-full border border-red-200 py-2 text-xs font-bold text-red-600 disabled:opacity-40"
                disabled={!selectedConversation}
                onClick={() => selectedConversation && blockContact(selectedConversation.id)}
                type="button"
              >
                Block from Contacts
              </button>
            </div>
          </div>
          <div className="mt-auto border-t border-zinc-100 p-6">
            <div className="flex items-center justify-between text-[10px] uppercase text-zinc-400">
              <span>Last Synced</span>
              <span>14:26:45 UTC</span>
            </div>
          </div>
        </aside>
      </div>
    </AppLayout>
  );
}
