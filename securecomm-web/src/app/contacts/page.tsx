"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AppLayout } from "@/components/layouts";
import { useAppState } from "@/components/app-state";

type ContactsView = "contacts" | "friend-requests" | "blocked-users" | "verifications";
type RequestTab = "incoming" | "outgoing";

export default function ContactsPage() {
  const {
    contacts,
    incomingRequests,
    outgoingRequests,
    blockedUsers,
    toggleVerify,
    removeFriend,
    blockContact,
    acceptRequest,
    declineRequest,
    cancelOutgoingRequest,
    unblockUser,
    setSelectedConversationId,
  } = useAppState();
  const [activeView, setActiveView] = useState<ContactsView>("contacts");
  const [requestTab, setRequestTab] = useState<RequestTab>("incoming");
  const [filter, setFilter] = useState("");
  const [status, setStatus] = useState("Directory synced with the secure contacts service.");

  const filteredContacts = useMemo(() => {
    const keyword = filter.trim().toLowerCase();
    if (!keyword) {
      return contacts;
    }

    return contacts.filter(
      (contact) =>
        contact.name.toLowerCase().includes(keyword) ||
        contact.fingerprint.toLowerCase().includes(keyword),
    );
  }, [contacts, filter]);

  async function handleToggleVerify(contactId: string) {
    try {
      await toggleVerify(contactId);
      setStatus("Contact verification state updated.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to update verification state.");
    }
  }

  async function handleRemoveFriend(contactId: string) {
    try {
      await removeFriend(contactId);
      setStatus("Contact removed.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to remove contact.");
    }
  }

  async function handleBlockContact(contactId: string) {
    try {
      await blockContact(contactId);
      setStatus("Contact blocked.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to block contact.");
    }
  }

  async function handleAcceptRequest(requestId: string) {
    try {
      await acceptRequest(requestId);
      setStatus("Friend request accepted.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to accept request.");
    }
  }

  async function handleDeclineRequest(requestId: string) {
    try {
      await declineRequest(requestId);
      setStatus("Friend request declined.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to decline request.");
    }
  }

  async function handleCancelRequest(requestId: string) {
    try {
      await cancelOutgoingRequest(requestId);
      setStatus("Outgoing friend request cancelled.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to cancel outgoing request.");
    }
  }

  async function handleUnblockUser(blockId: string) {
    try {
      await unblockUser(blockId);
      setStatus("Blocked contact restored.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to unblock contact.");
    }
  }

  return (
    <AppLayout
      title="Contacts"
      description="Manage trusted peers, verification state, and access to chat."
    >
      <div className="border border-zinc-200 bg-white">
        <header className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <div>
            <p className="section-title">Directory</p>
            <h2 className="mt-1 text-xl font-bold uppercase tracking-tight">Contacts</h2>
          </div>
          <div className="flex items-center gap-4">
            {activeView === "contacts" ? (
              <>
                <input
                  className="w-full max-w-xs border border-zinc-300 bg-panel px-4 py-2 text-sm"
                  onChange={(event) => setFilter(event.target.value)}
                  placeholder="Filter by name..."
                  type="text"
                  value={filter}
                />
                <Link
                  className="bg-black px-3 py-2 text-xs font-bold uppercase tracking-wider text-white"
                  href="/add-contact"
                >
                  Add Contact
                </Link>
              </>
            ) : (
              <div className="text-xs uppercase tracking-widest text-muted">
                {activeView === "friend-requests"
                  ? `${incomingRequests.length + outgoingRequests.length} active requests`
                  : activeView === "blocked-users"
                    ? `${blockedUsers.length} blocked users`
                    : `${contacts.filter((contact) => contact.verified).length} verified contacts`}
              </div>
            )}
          </div>
        </header>
        <div className="border-b border-zinc-100 bg-zinc-50 px-6 py-3 text-sm text-muted">
          {status}
        </div>

        <div className="flex flex-col md:flex-row">
          <nav className="w-full border-r border-zinc-200 p-4 md:w-64">
            <div className="mb-6">
              <h3 className="mb-4 text-[10px] font-bold uppercase tracking-[0.2em] text-muted">
                Communication
              </h3>
              <div className="space-y-1 text-sm">
                <button
                  className={`w-full px-3 py-2 text-left ${activeView === "contacts" ? "bg-panel font-medium" : "text-muted hover:bg-zinc-50"}`}
                  onClick={() => setActiveView("contacts")}
                  type="button"
                >
                  Contacts
                </button>
              </div>
            </div>
            <div>
              <h3 className="mb-4 text-[10px] font-bold uppercase tracking-[0.2em] text-muted">
                Contact Tools
              </h3>
              <div className="space-y-1 text-sm">
                {[
                  { id: "friend-requests" as const, label: "Friend Requests" },
                  { id: "blocked-users" as const, label: "Blocked Users" },
                  { id: "verifications" as const, label: "Verifications" },
                ].map((item) => (
                  <button
                    className={`w-full px-3 py-2 text-left ${
                      activeView === item.id ? "bg-panel font-medium" : "text-muted hover:bg-zinc-50"
                    }`}
                    key={item.id}
                    onClick={() => setActiveView(item.id)}
                    type="button"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </nav>

          <div className="flex-1 overflow-x-auto">
            {activeView === "contacts" ? (
              <table className="min-w-[800px] w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-200">
                    <th className="bg-panel px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-muted">
                      Name
                    </th>
                    <th className="bg-panel px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-muted">
                      Fingerprint
                    </th>
                    <th className="bg-panel px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-muted">
                      Trust
                    </th>
                    <th className="bg-panel px-6 py-4 text-right text-[11px] font-bold uppercase tracking-widest text-muted">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredContacts.map((contact) => (
                    <tr className="border-b border-zinc-100" key={contact.id}>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center bg-zinc-200 text-xs font-bold uppercase">
                            {contact.name.slice(0, 2)}
                          </div>
                          <div>
                            <p className="text-sm font-semibold">{contact.name}</p>
                            <p className="text-[10px] uppercase tracking-tight text-muted">
                              {contact.lastSeen}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <code className="mono bg-panel px-2 py-1 text-xs text-muted">
                          {contact.fingerprint}
                        </code>
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <p className="text-[10px] font-bold uppercase tracking-widest">
                            {contact.verified ? "Verified" : "Not Verified"}
                          </p>
                          <p className="text-[10px] uppercase tracking-tight text-muted">
                            {contact.status}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1 whitespace-nowrap">
                          <Link
                            className="inline-flex h-7 items-center justify-center whitespace-nowrap bg-black px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white"
                            href="/chat"
                            onClick={() => setSelectedConversationId(contact.id)}
                          >
                            Chat
                          </Link>
                          <button
                            className="inline-flex h-7 items-center justify-center whitespace-nowrap border border-zinc-200 px-3 py-1 text-[10px] font-bold uppercase tracking-wider"
                            onClick={() => void handleToggleVerify(contact.id)}
                            type="button"
                          >
                            {contact.verified ? "Verified" : "Verify"}
                          </button>
                          <button
                            className="inline-flex h-7 items-center justify-center whitespace-nowrap border border-zinc-200 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-muted"
                            onClick={() => void handleBlockContact(contact.id)}
                            type="button"
                          >
                            Block
                          </button>
                          <button
                            className="inline-flex h-7 min-w-[146px] items-center justify-center whitespace-nowrap border border-zinc-200 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-muted"
                            onClick={() => void handleRemoveFriend(contact.id)}
                            type="button"
                          >
                            Remove Friend
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredContacts.length === 0 ? (
                    <tr>
                      <td className="px-6 py-12 text-center text-sm text-muted" colSpan={4}>
                        {contacts.length === 0
                          ? "No accepted contacts yet. Add a contact or accept a friend request to start chatting."
                          : "No contacts match the current filter."}
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            ) : null}

            {activeView === "friend-requests" ? (
              <div>
                <div className="flex border-b border-zinc-200 bg-panel">
                  <button
                    className={`flex-1 border-b-2 py-4 text-center text-sm font-semibold uppercase tracking-wider ${
                      requestTab === "incoming" ? "border-black text-black" : "border-transparent text-muted"
                    }`}
                    onClick={() => setRequestTab("incoming")}
                    type="button"
                  >
                    Incoming
                  </button>
                  <button
                    className={`flex-1 border-b-2 py-4 text-center text-sm font-semibold uppercase tracking-wider ${
                      requestTab === "outgoing" ? "border-black text-black" : "border-transparent text-muted"
                    }`}
                    onClick={() => setRequestTab("outgoing")}
                    type="button"
                  >
                    Outgoing
                  </button>
                </div>

                {requestTab === "incoming" ? (
                  <div>
                    <div className="border-b border-zinc-200 bg-panel px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-muted">
                      Incoming Requests
                    </div>
                    {incomingRequests.length === 0 ? (
                      <div className="px-6 py-12 text-center text-sm text-muted">
                        No incoming requests at the moment.
                      </div>
                    ) : null}
                    {incomingRequests.map((request) => (
                      <div className="flex items-center gap-4 border-b border-zinc-100 px-6 py-4" key={request.id}>
                        <div className="flex h-8 w-8 items-center justify-center bg-zinc-200 text-xs font-bold uppercase">
                          {request.name.slice(0, 2)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">{request.name}</p>
                          <p className="truncate text-[10px] uppercase tracking-tight text-muted">
                            {request.requestedAt}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            className="bg-black px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white"
                            onClick={() => void handleAcceptRequest(request.id)}
                            type="button"
                          >
                            Accept
                          </button>
                          <button
                            className="border border-zinc-200 px-3 py-1 text-[10px] font-bold uppercase tracking-wider"
                            onClick={() => void handleDeclineRequest(request.id)}
                            type="button"
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div>
                    <div className="border-b border-zinc-200 bg-panel px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-muted">
                      Outgoing Requests
                    </div>
                    {outgoingRequests.length === 0 ? (
                      <div className="px-6 py-12 text-center text-sm text-muted">
                        No outgoing requests are currently pending.
                      </div>
                    ) : null}
                    {outgoingRequests.map((request) => (
                      <div className="flex items-center gap-4 border-b border-zinc-100 px-6 py-4" key={request.id}>
                        <div className="flex h-8 w-8 items-center justify-center bg-zinc-200 text-xs font-bold uppercase">
                          {request.name.slice(0, 2)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">{request.name}</p>
                          <p className="truncate text-[10px] uppercase tracking-tight text-muted">
                            {request.requestedAt}
                          </p>
                        </div>
                        <button
                          className="border border-zinc-200 px-3 py-1 text-[10px] font-bold uppercase tracking-wider"
                          onClick={() => void handleCancelRequest(request.id)}
                          type="button"
                        >
                          Cancel
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : null}

            {activeView === "blocked-users" ? (
              <div>
                <div className="border-b border-zinc-200 bg-panel px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-muted">
                  Blocked Users
                </div>
                {blockedUsers.length === 0 ? (
                  <div className="px-6 py-12 text-center text-sm text-muted">
                    No blocked users in the local list.
                  </div>
                ) : null}
                {blockedUsers.map((user) => (
                  <div className="flex items-center justify-between gap-4 border-b border-zinc-100 px-6 py-4" key={user.id}>
                    <div>
                      <p className="text-sm font-semibold">{user.name}</p>
                      <p className="mt-1 text-[10px] uppercase tracking-tight text-muted">{user.reason}</p>
                    </div>
                    <button
                      className="border border-zinc-200 px-3 py-1 text-[10px] font-bold uppercase tracking-wider"
                      onClick={() => void handleUnblockUser(user.id)}
                      type="button"
                    >
                      Unblock
                    </button>
                  </div>
                ))}
              </div>
            ) : null}

            {activeView === "verifications" ? (
              <div>
                <div className="border-b border-zinc-200 bg-panel px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-muted">
                  Verifications
                </div>
                {contacts.map((contact) => (
                  <div className="border-b border-zinc-100 px-6 py-4" key={contact.id}>
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold">{contact.name}</p>
                        <p className="mt-1 text-[10px] uppercase tracking-tight text-muted">
                          {contact.verified ? "Verified" : "Awaiting Verification"}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <code className="mono bg-panel px-2 py-1 text-xs text-muted">
                          {contact.fingerprint}
                        </code>
                        <button
                          className="border border-zinc-200 px-3 py-1 text-[10px] font-bold uppercase tracking-wider"
                          onClick={() => void handleToggleVerify(contact.id)}
                          type="button"
                        >
                          {contact.verified ? "Verified" : "Mark Verified"}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                {contacts.length === 0 ? (
                  <div className="px-6 py-12 text-center text-sm text-muted">
                    No contacts are available to verify yet.
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        <footer className="border-t border-zinc-200 p-4 text-center">
          <p className="text-[10px] uppercase tracking-widest text-muted">
            End of Directory | End-to-End Encrypted
          </p>
        </footer>
      </div>
    </AppLayout>
  );
}
