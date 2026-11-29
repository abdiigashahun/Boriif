import { ImageResponse } from "next/og";
import { getDictionary } from "@/i18n";
import { getPublishedPostBySlug } from "@/lib/posts/public-queries";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default async function PostOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const dict = getDictionary("om");
  const post = await getPublishedPostBySlug(slug);

  const title = post?.title ?? dict.brand.name;
  const categoryName = post
    ? (dict.categories[post.category_slug]?.name ?? post.category_slug)
    : dict.brand.tagline;
  const authorName = post
    ? post.author.full_name || post.author.username
    : dict.brand.name;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background: "linear-gradient(135deg, #1b1917 0%, #292524 60%, #7c2d12 100%)",
          color: "#faf8f5",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
          }}
        >
          <span style={{ fontSize: 28, fontWeight: 700, color: "#ea8c44" }}>
            {dict.brand.name}
          </span>
          <span
            style={{
              fontSize: 22,
              padding: "8px 20px",
              borderRadius: "999px",
              background: "rgba(234, 140, 68, 0.2)",
              color: "#fed7aa",
            }}
          >
            {categoryName}
          </span>
        </div>

        <div
          style={{
            fontSize: 56,
            fontWeight: 800,
            lineHeight: 1.2,
            maxWidth: "1040px",
          }}
        >
          {title.slice(0, 110)}
        </div>

        <div style={{ fontSize: 24, color: "#d6cfc2" }}>
          {authorName}
        </div>
      </div>
    ),
    size
  );
}
