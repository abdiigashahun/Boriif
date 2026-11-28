"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Flag } from "lucide-react";
import { getDictionary } from "@/i18n";
import { createReportAction } from "@/lib/actions/reports";
import { REPORT_REASONS, type ReportReason } from "@/lib/reports/schemas";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface ReportButtonProps {
  targetType: "post" | "comment";
  targetId: string;
  postSlug: string;
  isAuthenticated: boolean;
  isSuspended: boolean;
  compact?: boolean;
}

export function ReportButton({
  targetType,
  targetId,
  postSlug,
  isAuthenticated,
  isSuspended,
  compact = false,
}: ReportButtonProps) {
  const dict = getDictionary("om");
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>("spam");
  const [details, setDetails] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!isAuthenticated) {
    return (
      <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
        <Link href={`/auth/sign-in?next=/posts/${postSlug}`}>
          <Flag className="size-3.5" aria-hidden="true" />
          {!compact && <span>{dict.report.buttonLabel}</span>}
        </Link>
      </Button>
    );
  }

  if (isSuspended) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isPending) return;
    setErrorMsg(null);

    startTransition(async () => {
      const res = await createReportAction({
        targetType,
        targetId,
        reason,
        details,
      });

      if (!res.ok) {
        setErrorMsg(res.error ?? dict.common.errorTitle);
        return;
      }

      setSubmitted(true);
      setDetails("");
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          setSubmitted(false);
          setErrorMsg(null);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:text-destructive"
          aria-label={dict.report.buttonLabel}
        >
          <Flag className="size-3.5" aria-hidden="true" />
          {!compact && <span>{dict.report.buttonLabel}</span>}
        </Button>
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>{dict.report.dialogTitle}</DialogTitle>
          <DialogDescription>{dict.report.dialogSubtitle}</DialogDescription>
        </DialogHeader>

        {submitted ? (
          <div className="mt-4 space-y-4">
            <p className="rounded-md border border-accent-foreground/20 bg-accent px-3 py-2 text-sm text-accent-foreground">
              {dict.report.reportSuccess}
            </p>
            <Button type="button" className="w-full" onClick={() => setOpen(false)}>
              {dict.post.cancelButton}
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {errorMsg && (
              <p
                role="alert"
                className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                {errorMsg}
              </p>
            )}

            <fieldset className="space-y-2">
              <legend className="sr-only">{dict.report.dialogTitle}</legend>
              {REPORT_REASONS.map((key) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center gap-2.5 rounded-md border border-border px-3 py-2 text-sm hover:bg-secondary/60"
                >
                  <input
                    type="radio"
                    name={`report-reason-${targetId}`}
                    value={key}
                    checked={reason === key}
                    onChange={() => setReason(key)}
                    className="accent-primary"
                  />
                  <span>{dict.report.reasons[key]}</span>
                </label>
              ))}
            </fieldset>

            <Textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              maxLength={500}
              rows={3}
              placeholder={dict.report.detailsPlaceholder}
              aria-label={dict.report.detailsPlaceholder}
            />

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setOpen(false)}
              >
                {dict.post.cancelButton}
              </Button>
              <Button type="submit" variant="destructive" disabled={isPending}>
                {isPending ? dict.common.loading : dict.report.submitReport}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
