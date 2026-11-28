"use client";

import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { getDictionary } from "@/i18n";
import { Button } from "@/components/ui/button";

export function ShareButtons({ url, title }: { url: string; title: string }) {
  const dict = getDictionary("om");
  const [copied, setCopied] = useState(false);

  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <Share2 className="size-4" aria-hidden="true" />
        <span>{dict.post.shareTitle}</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button asChild variant="outline" size="sm">
          <a
            href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {dict.post.shareTelegram}
          </a>
        </Button>

        <Button asChild variant="outline" size="sm">
          <a
            href={`https://wa.me/?text=${encodedTitle}%20${encodedUrl}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {dict.post.shareWhatsApp}
          </a>
        </Button>

        <Button asChild variant="outline" size="sm">
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {dict.post.shareFacebook}
          </a>
        </Button>

        <Button type="button" variant="secondary" size="sm" onClick={copyLink}>
          {copied ? (
            <>
              <Check className="size-3.5" />
              {dict.post.linkCopied}
            </>
          ) : (
            <>
              <Copy className="size-3.5" />
              {dict.post.copyLink}
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
