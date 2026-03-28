"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AppLayout } from "@/components/layouts";
import { useAppState, useConversationList } from "@/components/app-state";

const ttlOptions = ["No expiry", "30 seconds", "5 minutes", "10 minutes", "Custom duration"];

export default function MessageExpirationPage() {
  const router = useRouter();
  const { selectedConversationId, ttlMap, saveConversationTtl } = useAppState();
  const conversations = useConversationList();
  const selectedConversation =
    conversations.find((conversation) => conversation.id === selectedConversationId) ?? conversations[0];
  const [selectedOption, setSelectedOption] = useState(
    selectedConversation ? ttlMap[selectedConversation.id] ?? "No expiry" : "No expiry",
  );
  const [status, setStatus] = useState("");

  function handleApply() {
    if (!selectedConversation) {
      setStatus("Open a conversation in chat before editing expiration settings.");
      return;
    }

    saveConversationTtl(selectedConversation.id, selectedOption);
    setStatus(`TTL saved for ${selectedConversation.name}.`);
    router.push("/chat");
  }

  return (
    <AppLayout
      title="Message Expiration"
      description="Configure timed self-destruct behavior for a conversation."
    >
      <div className="mx-auto w-full max-w-md">
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
          <div className="border-b border-zinc-100 p-6">
            <div className="mb-2 flex items-center gap-3">
              <span className="text-lg font-black">TTL</span>
              <h1 className="text-xl font-semibold uppercase">Conversation Settings</h1>
            </div>
            <p className="text-sm text-muted">
              {selectedConversation
                ? `Configure automated message expiration for ${selectedConversation.name}.`
                : "Select a conversation first, then return here to configure TTL."}
            </p>
          </div>
          <div className="p-6">
            <form className="space-y-6">
              <div className="space-y-3">
                <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">
                  Expiration Timer
                </label>
                <div className="space-y-2">
                  {ttlOptions.map((option, index) => (
                    <label
                      className="flex cursor-pointer items-center justify-between rounded border border-zinc-200 p-4 transition-colors hover:border-zinc-900"
                      key={option}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          checked={selectedOption === option}
                          className="h-4 w-4 border-zinc-300 text-zinc-900 focus:ring-zinc-900"
                          name="expiry"
                          onChange={() => setSelectedOption(option)}
                          type="radio"
                        />
                        <span className="font-medium">{option}</span>
                      </div>
                      {index === 0 ? <span className="text-xs text-zinc-400">Default</span> : null}
                    </label>
                  ))}
                </div>
              </div>
              <div className="border-l-2 border-zinc-900 bg-zinc-50 p-4">
                <p className="text-[13px] italic leading-relaxed text-muted">
                  Note: Self-destruction is handled on a best-effort basis. Local client deletion
                  occurs immediately, but cached copies on intermediate nodes cannot be guaranteed
                  for erasure.
                </p>
              </div>
              {status ? (
                <div className="border border-zinc-200 bg-panel px-4 py-3 text-sm text-muted">
                  {status}
                </div>
              ) : null}
              <div className="pt-2">
                <button
                  className="flex w-full items-center justify-center rounded bg-zinc-900 px-6 py-3 text-sm font-bold uppercase tracking-widest text-white"
                  onClick={handleApply}
                  type="button"
                >
                  Apply Settings
                </button>
              </div>
            </form>
          </div>
          <div className="relative flex h-24 items-center justify-center overflow-hidden bg-zinc-100">
            <div className="z-10 flex items-center gap-2 text-zinc-400">
              <span className="text-lg font-black">V</span>
              <span className="mono text-xs uppercase tracking-tight">Secure Protocol v2.4</span>
            </div>
          </div>
        </div>
        <div className="mt-6 text-center">
          <Link className="text-sm text-muted underline underline-offset-4" href="/chat">
            Return to Chat
          </Link>
        </div>
      </div>
    </AppLayout>
  );
}
