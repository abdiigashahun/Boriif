"use client";

import { useEffect } from "react";
import { getDictionary } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const dict = getDictionary("om");

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-4 py-16">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <CardTitle>{dict.common.errorTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <Button type="button" onClick={reset}>
            {dict.common.retry}
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
