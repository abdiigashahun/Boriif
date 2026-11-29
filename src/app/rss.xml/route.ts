import { connection } from "next/server";
import { getDictionary } from "@/i18n";
import { getSiteUrl } from "@/lib/env";
import { getRssPosts } from "@/lib/posts/public-queries";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  await connection();
  const dict = getDictionary("om");
  const siteUrl = getSiteUrl();
  const posts = await getRssPosts(30);

  const itemsXml = posts
    .map((post) => {
      const link = `${siteUrl}/posts/${post.slug}`;
      const pubDate = new Date(
        post.published_at ?? post.created_at
      ).toUTCString();
      const authorName = post.author.full_name || post.author.username;
      const categoryName =
        dict.categories[post.category_slug]?.name ?? post.category_slug;

      return `
    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <category>${escapeXml(categoryName)}</category>
      <author>${escapeXml(authorName)}</author>
      <description>${escapeXml(post.excerpt || post.title)}</description>
    </item>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(dict.brand.name)} — ${escapeXml(dict.brand.tagline)}</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>${escapeXml(dict.brand.description)}</description>
    <language>om</language>
    <atom:link href="${escapeXml(`${siteUrl}/rss.xml`)}" rel="self" type="application/rss+xml" />${itemsXml}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600",
    },
  });
}
