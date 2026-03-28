"use client";

import { AppLayout } from "@/components/layouts";
import { useAppState } from "@/components/app-state";
import { Button, EmptyState, SectionCard } from "@/components/ui";

export default function BlockedUsersPage() {
  const { blockedUsers, unblockUser } = useAppState();

  return (
    <AppLayout
      title="Blocked Users"
      description="Blocked contacts should be ignored for requests and messages until manually unblocked."
    >
      <SectionCard title="Block List" description="Required by the project brief.">
        <div className="space-y-4">
          {blockedUsers.map((user) => (
            <div className="panel-muted p-4" key={user.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{user.name}</p>
                  <p className="mt-1 text-sm text-muted">{user.reason}</p>
                </div>
                <Button onClick={() => void unblockUser(user.id)} variant="outline">
                  Unblock
                </Button>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
      {blockedUsers.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            body="This empty state is useful after a fresh install or after clearing the block list."
            title="No blocked users"
          />
        </div>
      ) : null}
    </AppLayout>
  );
}
