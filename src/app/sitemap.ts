import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { CATEGORY_SLUGS } from "@/i18n";
import { getSiteUrl } from "@/lib/env";
import { getSitemapData } from "@/lib/posts/public-queries";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const siteUrl = getSiteUrl();
  const { posts, writers } = await getSitemapData();

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${siteUrl}/rules`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    ...CATEGORY_SLUGS.map((slug) => ({
      url: `${siteUrl}/category/${slug}`,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
  ];

  const postEntries: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${siteUrl}/posts/${post.slug}`,
    lastModified: new Date(post.updated_at),
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  const writerEntries: MetadataRoute.Sitemap = writers.map((writer) => ({
    url: `${siteUrl}/writer/${writer.username}`,
    lastModified: new Date(writer.updated_at),
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  return [...staticEntries, ...postEntries, ...writerEntries];
}
