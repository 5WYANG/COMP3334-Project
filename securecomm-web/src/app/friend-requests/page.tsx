"use client";

import { useMemo, useState } from "react";
import { AppLayout } from "@/components/layouts";
import { useAppState } from "@/components/app-state";

type RequestTab = "incoming" | "outgoing";

export default function FriendRequestsPage() {
  const {
    incomingRequests,
    outgoingRequests,
    acceptRequest: acceptRequestFromStore,
    declineRequest: declineRequestFromStore,
    cancelOutgoingRequest,
  } = useAppState();
  const [activeTab, setActiveTab] = useState<RequestTab>("incoming");
  const [lastAction, setLastAction] = useState("No recent request action.");

  const visibleRequests = useMemo(
    () => (activeTab === "incoming" ? incomingRequests : outgoingRequests),
    [activeTab, incomingRequests, outgoingRequests],
  );

  async function acceptRequest(requestId: string) {
    const request = incomingRequests.find((item) => item.id === requestId);
    try {
      await acceptRequestFromStore(requestId);
      setLastAction(request ? `Accepted request from ${request.name}.` : "Request accepted.");
    } catch (error) {
      setLastAction(error instanceof Error ? error.message : "Unable to accept request.");
    }
  }

  async function declineRequest(requestId: string) {
    const request = incomingRequests.find((item) => item.id === requestId);
    try {
      await declineRequestFromStore(requestId);
      setLastAction(request ? `Declined request from ${request.name}.` : "Request declined.");
    } catch (error) {
      setLastAction(error instanceof Error ? error.message : "Unable to decline request.");
    }
  }

  async function cancelRequest(requestId: string) {
    const request = outgoingRequests.find((item) => item.id === requestId);
    try {
      await cancelOutgoingRequest(requestId);
      setLastAction(request ? `Cancelled outgoing request to ${request.name}.` : "Outgoing request cancelled.");
    } catch (error) {
      setLastAction(error instanceof Error ? error.message : "Unable to cancel outgoing request.");
    }
  }

  return (
    <AppLayout
      title="Friend Requests"
      description="Incoming and outgoing request queues with accept, decline, and cancel actions."
    >
      <div className="mx-auto w-full max-w-[640px] border border-zinc-200 bg-white shadow-sm">
        <header className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <div>
            <p className="section-title">Requests</p>
            <h2 className="mt-1 text-xl font-bold tracking-tight">Friend Requests</h2>
          </div>
          <div className="border border-zinc-200 px-3 py-2 text-xs uppercase tracking-widest text-muted">
            {activeTab === "incoming"
              ? `${incomingRequests.length} incoming`
              : `${outgoingRequests.length} outgoing`}
          </div>
        </header>

        <div className="flex border-b border-zinc-200">
          <button
            className={`flex-1 border-b-2 py-4 text-center text-sm font-semibold uppercase tracking-wider ${
              activeTab === "incoming" ? "border-black text-black" : "border-transparent text-muted"
            }`}
            onClick={() => setActiveTab("incoming")}
            type="button"
          >
            Incoming
          </button>
          <button
            className={`flex-1 border-b-2 py-4 text-center text-sm font-semibold uppercase tracking-wider ${
              activeTab === "outgoing" ? "border-black text-black" : "border-transparent text-muted"
            }`}
            onClick={() => setActiveTab("outgoing")}
            type="button"
          >
            Outgoing
          </button>
        </div>

        <div className="border-b border-zinc-100 px-6 py-4">
          <h3 className="text-xs font-bold uppercase tracking-widest text-muted">
            {activeTab === "incoming"
              ? `New Requests (${incomingRequests.length})`
              : `Pending Outgoing (${outgoingRequests.length})`}
          </h3>
          <p className="mt-2 text-sm text-muted">{lastAction}</p>
        </div>

        <div>
          {visibleRequests.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-muted">
              {activeTab === "incoming"
                ? "No incoming requests at the moment."
                : "No outgoing requests are currently pending."}
            </div>
          ) : null}

          {activeTab === "incoming"
            ? incomingRequests.map((request) => (
                <div
                  className="flex items-center gap-4 border-b border-zinc-100 px-6 py-5"
                  key={request.id}
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border border-zinc-200 bg-zinc-100 text-xs font-bold uppercase">
                    {request.name.slice(0, 2)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-semibold">{request.name}</p>
                    <p className="truncate text-sm text-muted">{request.requestedAt}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      className="h-9 bg-black px-4 text-sm font-medium text-white"
                      onClick={() => void acceptRequest(request.id)}
                      type="button"
                    >
                      Accept
                    </button>
                    <button
                      className="h-9 border border-zinc-300 px-4 text-sm font-medium"
                      onClick={() => void declineRequest(request.id)}
                      type="button"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))
            : outgoingRequests.map((request) => (
                <div
                  className="flex items-center gap-4 border-b border-zinc-100 px-6 py-5 opacity-80"
                  key={request.id}
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border border-zinc-200 bg-zinc-100 text-xs font-bold uppercase">
                    {request.name.slice(0, 2)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-semibold">{request.name}</p>
                    <p className="truncate text-sm text-muted">{request.requestedAt}</p>
                  </div>
                  <button
                    className="h-9 border border-zinc-300 px-4 text-sm font-medium"
                    onClick={() => void cancelRequest(request.id)}
                    type="button"
                  >
                    Cancel
                  </button>
                </div>
              ))}
        </div>

        <div className="px-6 py-4 text-center">
          <p className="text-xs text-muted">
            Showing {incomingRequests.length + outgoingRequests.length} active requests
          </p>
        </div>
      </div>
    </AppLayout>
  );
}
