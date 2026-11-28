import Link from "next/link";
import { getDictionary } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function NotFound() {
  const dict = getDictionary("om");

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-4 py-16">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <CardTitle>{dict.common.notFoundTitle}</CardTitle>
          <CardDescription>{dict.common.notFoundBody}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href="/">{dict.common.backHome}</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
