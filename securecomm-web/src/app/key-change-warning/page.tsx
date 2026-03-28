"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppLayout } from "@/components/layouts";
import { useAppState, useConversationList } from "@/components/app-state";

export default function KeyChangeWarningPage() {
  const router = useRouter();
  const {
    selectedConversationId,
    continueAfterKeyWarning,
    blockContact,
    contacts,
  } = useAppState();
  const conversations = useConversationList();
  const selectedConversation =
    conversations.find((conversation) => conversation.id === selectedConversationId) ?? conversations[0];
  const selectedContact =
    contacts.find((contact) => contact.id === selectedConversation?.id) ?? null;

  function handleContinue() {
    if (!selectedConversation) {
      router.push("/chat");
      return;
    }

    continueAfterKeyWarning(selectedConversation.id);
    router.push("/chat");
  }

  async function handleBlock() {
    if (!selectedConversation) {
      router.push("/blocked-users");
      return;
    }

    await blockContact(selectedConversation.id);
    router.push("/blocked-users");
  }

  return (
    <AppLayout
      title="Key Change Warning"
      description="Warn the user when a contact identity key changes and explain the local policy."
    >
      <div className="mx-auto flex w-full max-w-[600px] flex-col items-center border-4 border-zinc-900 p-8 md:p-12">
        <div className="mb-8 flex w-full flex-col items-center">
          <div className="mb-4 text-7xl font-black">!</div>
          <h1 className="w-full border-y-4 border-zinc-900 py-4 text-center text-5xl font-black uppercase tracking-tighter md:text-6xl">
            Security Alert
          </h1>
        </div>
        <div className="mb-8 w-full">
          <div className="flex aspect-video w-full items-center justify-center border border-zinc-900 bg-zinc-900">
            <div className="border-2 border-zinc-900 bg-white p-4">
              <span className="text-5xl font-black">FP</span>
            </div>
          </div>
        </div>
        <div className="w-full space-y-6 text-center">
          <h2 className="text-2xl font-black uppercase tracking-tight">Identity Key Changed</h2>
          <div className="border-l-8 border-zinc-900 bg-zinc-100 p-6">
            <p className="text-left text-lg font-medium italic leading-relaxed">
              The unique encryption key for{" "}
              <span className="font-black underline">
                @{selectedConversation?.name ?? "current_contact"}
              </span>{" "}
              has been modified. This can happen after reinstalling the app or switching devices,
              but it can also indicate an interception attempt. Our local policy allows chat to
              continue only with a visible warning until the contact is re-verified.
            </p>
          </div>
          <div className="flex w-full flex-col gap-4 pt-8">
            <button
              className="w-full bg-zinc-900 py-5 text-lg font-black uppercase tracking-widest text-white"
              onClick={handleContinue}
              type="button"
            >
              Continue with Warning
            </button>
            <button
              className="w-full border-4 border-zinc-900 bg-white py-5 text-lg font-black uppercase tracking-widest text-zinc-900"
              onClick={() => void handleBlock()}
              type="button"
            >
              Block Connection
            </button>
          </div>
          <div className="pt-8 text-xs font-bold uppercase text-zinc-500">
            End-to-end encryption integrity check failed
          </div>
        </div>
        <footer className="mt-12 text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">
          Verification Required | Hash: {selectedContact?.fingerprint ?? "Unavailable"} | Protocol
          {" "}v4.0
        </footer>
        <div className="mt-6 text-center">
          <Link className="text-sm text-muted underline underline-offset-4" href="/chat">
            Return to Chat
          </Link>
        </div>
      </div>
    </AppLayout>
  );
}
