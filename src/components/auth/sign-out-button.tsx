"use client";

import { useState, useTransition } from "react";
import { LogOut } from "lucide-react";
import { getDictionary } from "@/i18n";
import { signOutAction } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function SignOutButton() {
  const dict = getDictionary("om");
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleConfirmSignOut() {
    startTransition(async () => {
      await signOutAction();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="ghost" size="sm">
          <LogOut className="size-4" aria-hidden="true" />
          <span>{dict.nav.signOut}</span>
        </Button>
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>{dict.auth.signOutConfirmTitle}</DialogTitle>
          <DialogDescription>{dict.auth.signOutConfirmBody}</DialogDescription>
        </DialogHeader>

        <div className="mt-5 flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={isPending}
          >
            {dict.common.cancel}
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirmSignOut}
            disabled={isPending}
          >
            {isPending ? dict.common.loading : dict.auth.signOutConfirmAction}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
