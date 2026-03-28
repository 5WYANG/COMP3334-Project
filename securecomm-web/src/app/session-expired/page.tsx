"use client";

import { useEffect } from "react";
import { AuthLayout } from "@/components/layouts";
import { Button } from "@/components/ui";
import { useAppState } from "@/components/app-state";

export default function SessionExpiredPage() {
  const { expireSession } = useAppState();

  useEffect(() => {
    expireSession();
  }, [expireSession]);

  return (
    <AuthLayout
      title="Session Expired"
      description="Tokens should expire and the user should be redirected to a safe re-authentication flow."
    >
      <div className="space-y-5">
        <div className="warning-banner text-sm">
          Your authenticated session is no longer valid. Please sign in again to continue using
          the secure messaging console.
        </div>
        <Button href="/login" variant="solid">
          Return to Login
        </Button>
      </div>
    </AuthLayout>
  );
}
