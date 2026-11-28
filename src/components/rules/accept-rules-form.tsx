"use client";

import { useActionState } from "react";
import { getDictionary } from "@/i18n";
import { acceptRulesAction, type RulesActionState } from "@/lib/actions/rules";
import { Button } from "@/components/ui/button";

const initialState: RulesActionState = { status: "idle" };

export function AcceptRulesForm() {
  const dict = getDictionary("om");
  const [state, formAction, isPending] = useActionState(
    acceptRulesAction,
    initialState
  );

  return (
    <form action={formAction} className="space-y-4">
      {state.status === "error" && state.message && (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {state.message}
        </div>
      )}

      <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-card p-4 text-sm">
        <input
          type="checkbox"
          name="accepted"
          value="on"
          required
          className="mt-1 size-4 accent-primary"
        />
        <span className="leading-relaxed">{dict.rules.acceptCheckbox}</span>
      </label>

      <Button type="submit" disabled={isPending}>
        {isPending ? dict.common.loading : dict.rules.acceptButton}
      </Button>
    </form>
  );
}
