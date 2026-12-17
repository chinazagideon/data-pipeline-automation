"use client";

import { useFormStatus } from "react-dom";
import { Loader2, LogOut } from "lucide-react";
import { signOutAction } from "@/app/login/actions";
import { Button } from "@/components/ui/button";

interface UserMenuProps {
  email: string;
}

function SignOutSubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="ghost"
      size="sm"
      disabled={pending}
      aria-label="Sign out"
      className="h-8 gap-1.5 px-2.5 text-[12.5px] text-[#374151] hover:text-[#111111]"
    >
      {pending ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
      ) : (
        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span className="hidden sm:inline">{pending ? "Signing out..." : "Sign out"}</span>
    </Button>
  );
}

export function UserMenu({ email }: UserMenuProps) {
  return (
    <div className="flex items-center gap-2 border-l border-[#e5e7eb] pl-2.5">
      <span
        className="hidden max-w-[180px] truncate text-[12.5px] text-[#6b7280] md:inline"
        title={email}
      >
        {email}
      </span>
      <form action={signOutAction}>
        <SignOutSubmitButton />
      </form>
    </div>
  );
}
