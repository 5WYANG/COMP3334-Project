"use client";

import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import { AppLayout } from "@/components/layouts";
import { useAppState } from "@/components/app-state";

export default function AddContactPage() {
  const { searchUsers, searchDirectory, sendFriendRequest } = useAppState();
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [status, setStatus] = useState("Search by username or email to send a contact request.");
  const [isSearching, setIsSearching] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const filteredUsers = useMemo(() => {
    const keyword = submittedQuery.trim().toLowerCase();
    if (!keyword) {
      return searchUsers;
    }

    return searchUsers.filter(
      (user) =>
        user.name.toLowerCase().includes(keyword) ||
        user.email.toLowerCase().includes(keyword),
    );
  }, [searchUsers, submittedQuery]);

  const selectableIds = filteredUsers.filter((user) => !user.sent).map((user) => user.id);
  const selectedCount = selectedIds.filter((id) => selectableIds.includes(id)).length;
  const allVisibleAlreadySent = filteredUsers.length > 0 && filteredUsers.every((user) => user.sent);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSearching(true);
    setSubmittedQuery(query);
    setSelectedIds([]);
    try {
      const results = await searchDirectory(query);
      setStatus(
        results.length > 0
          ? `${results.length} matching users found. Direct messaging remains disabled until request acceptance.`
          : "No users matched the current search query. Try a different username or email.",
      );
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Search failed. Please try again.");
    } finally {
      setIsSearching(false);
    }
  }

  function toggleSelection(userId: string) {
    setSelectedIds((current) =>
      current.includes(userId)
        ? current.filter((id) => id !== userId)
        : [...current, userId],
    );
  }

  async function sendRequest(userId: string) {
    setIsSending(true);
    try {
      await sendFriendRequest(userId);
      setStatus("Friend request sent.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to send friend request.");
    } finally {
      setIsSending(false);
    }
    setSelectedIds((current) => current.filter((id) => id !== userId));
  }

  async function sendMultiple() {
    if (selectedCount === 0) {
      return;
    }

    setIsSending(true);
    try {
      await Promise.all(selectedIds.map((id) => sendFriendRequest(id)));
      setStatus(`${selectedCount} friend request${selectedCount === 1 ? "" : "s"} sent.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to send one or more requests.");
    } finally {
      setIsSending(false);
    }
    setSelectedIds([]);
  }

  return (
    <AppLayout
      title="Add Contact"
      description="Search by username, email, or contact code and send a friend request."
    >
      <div className="mx-auto flex min-h-[760px] w-full max-w-[800px] flex-col border-x border-zinc-200 bg-white">
        <header className="flex items-center justify-between border-b border-zinc-200 px-8 py-6">
          <div>
            <Link
              className="mb-3 inline-flex items-center border border-zinc-200 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-muted hover:bg-zinc-50"
              href="/contacts"
            >
              Back to Contacts
            </Link>
            <h1 className="text-2xl font-bold uppercase tracking-tight">Add Contact</h1>
          </div>
          <div className="text-xs font-medium uppercase tracking-widest text-muted">
            Directory / Search
          </div>
        </header>

        <div className="border-b border-zinc-200 px-8 py-8">
          <label className="mb-3 block text-xs font-bold uppercase tracking-widest text-muted">
            Find users
          </label>
          <div className="mb-4 border border-zinc-200 bg-zinc-50 p-4 text-sm text-muted">
            Direct messaging is disabled for non-friends. Users found here can only receive a
            friend request until the request is accepted.
          </div>
          <div className="mb-4 border border-zinc-200 bg-white p-4 text-sm text-muted">
            {status}
          </div>
          <form className="flex w-full" onSubmit={handleSearch}>
            <input
              className="flex-1 border border-zinc-300 px-4 py-3 text-base placeholder:text-zinc-400"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Enter username or email address..."
              type="text"
              value={query}
            />
            <button className="border border-zinc-900 bg-zinc-900 px-8 text-xs font-bold uppercase tracking-widest text-white disabled:opacity-50" disabled={isSearching} type="submit">
              {isSearching ? "Searching..." : "Search"}
            </button>
          </form>
        </div>

        <div className="flex-1 px-8 py-8">
          <div className="mb-6 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-widest text-muted">
              Search Results
            </h3>
            <span className="text-[10px] font-medium uppercase tracking-tighter text-zinc-400">
              {filteredUsers.length} matches found
            </span>
          </div>
          <div className="mb-0 grid grid-cols-12 border-b border-zinc-200 pb-3">
            <div className="col-span-1 flex items-center justify-center">
              <div className="h-4 w-4 border border-zinc-300" />
            </div>
            <div className="col-span-7 px-4">
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                User Identification
              </span>
            </div>
            <div className="col-span-4 text-right">
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                Action
              </span>
            </div>
          </div>

          {filteredUsers.length === 0 ? (
            <div className="border-b border-zinc-200 px-4 py-10 text-center text-sm text-muted">
              No users matched the current search query. Try a different username or email.
            </div>
          ) : null}

          {allVisibleAlreadySent ? (
            <div className="border-b border-zinc-200 bg-zinc-50 px-4 py-4 text-sm text-muted">
              All visible users already have a pending outgoing request.
            </div>
          ) : null}

          {filteredUsers.map((user) => (
            <div
              className="grid grid-cols-12 items-center border-b border-zinc-200 py-6 hover:bg-zinc-50"
              key={user.id}
            >
              <div className="col-span-1 flex items-center justify-center">
                <input
                  checked={selectedIds.includes(user.id)}
                  className="h-4 w-4 rounded-none border-zinc-300"
                  disabled={user.sent}
                  onChange={() => toggleSelection(user.id)}
                  type="checkbox"
                />
              </div>
              <div className="col-span-7 px-4">
                <div className="flex flex-col">
                  <span className="font-bold">{user.name}</span>
                  <span className="text-xs font-medium text-muted">{user.email}</span>
                </div>
              </div>
              <div className="col-span-4 text-right">
                {user.sent ? (
                  <span className="inline-block border border-zinc-200 bg-zinc-100 px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                    Request Sent
                  </span>
                ) : (
                  <button
                    className="border border-zinc-300 px-4 py-2 text-[10px] font-bold uppercase tracking-widest hover:bg-zinc-900 hover:text-white disabled:opacity-50"
                    disabled={isSending}
                    onClick={() => sendRequest(user.id)}
                    type="button"
                  >
                    Send Request
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <footer className="border-t border-zinc-200 bg-zinc-50 p-8">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-medium uppercase tracking-widest italic text-muted">
              Bulk actions: {selectedCount} item{selectedCount === 1 ? "" : "s"} selected
            </p>
            <div className="flex gap-4">
              <Link className="px-6 py-3 text-xs font-bold uppercase tracking-widest" href="/contacts">
                Cancel
              </Link>
              <button
                className={`border px-8 py-3 text-xs font-bold uppercase tracking-widest ${
                  selectedCount > 0
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "cursor-not-allowed border-zinc-900 bg-zinc-900 text-white opacity-50"
                }`}
                disabled={selectedCount === 0 || isSending}
                onClick={sendMultiple}
                type="button"
              >
                {isSending ? "Sending..." : "Send Multiple"}
              </button>
            </div>
          </div>
        </footer>
      </div>
    </AppLayout>
  );
}
