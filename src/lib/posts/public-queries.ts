import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/public";
import type { CategorySlug } from "@/i18n";
import type { UserRole } from "@/lib/auth/session";
import type { PostRecord } from "@/lib/posts/queries";

export interface AuthorSummary {
  id: string;
  username: string;
  full_name: string;
  avatar_url: string | null;
  bio: string;
  role: UserRole;
}

export interface PublicPost extends PostRecord {
  author: AuthorSummary;
  likes_count: number;
  comments_count: number;
}

const POST_WITH_AUTHOR_SELECT = `
  id,
  author_id,
  category_slug,
  title,
  slug,
  excerpt,
  content_html,
  cover_image_url,
  tags,
  sources,
  status,
  is_featured,
  is_hidden,
  rejection_reason,
  reading_time_minutes,
  published_at,
  created_at,
  updated_at,
  author:profiles!author_id (
    id,
    username,
    full_name,
    avatar_url,
    bio,
    role
  )
`;

function normalizeAuthor(raw: unknown): AuthorSummary {
  const item = Array.isArray(raw) ? raw[0] : raw;
  const obj = (item ?? {}) as Partial<AuthorSummary>;
  return {
    id: obj.id ?? "",
    username: obj.username ?? "boriif",
    full_name: obj.full_name ?? "Boriif",
    avatar_url: obj.avatar_url ?? null,
    bio: obj.bio ?? "",
    role: obj.role ?? "writer",
  };
}

function normalizePosts(
  rows: unknown[] | null,
  likesMap = new Map<string, number>(),
  commentsMap = new Map<string, number>()
): PublicPost[] {
  if (!rows) return [];
  return rows.map((row) => {
    const r = row as PostRecord & { author: unknown };
    return {
      ...r,
      author: normalizeAuthor(r.author),
      likes_count: likesMap.get(r.id) ?? 0,
      comments_count: commentsMap.get(r.id) ?? 0,
    };
  });
}

async function attachEngagementCounts(rows: unknown[] | null): Promise<PublicPost[]> {
  if (!rows || rows.length === 0) return [];
  const supabase = createPublicClient();
  if (!supabase) return normalizePosts(rows);

  const postIds = rows.map((r) => (r as { id: string }).id);
  const [{ data: likeRows }, { data: commentRows }] = await Promise.all([
    supabase.from("post_likes").select("post_id").in("post_id", postIds),
    supabase
      .from("comments")
      .select("post_id")
      .in("post_id", postIds)
      .eq("is_hidden", false),
  ]);

  const likesMap = new Map<string, number>();
  for (const row of likeRows ?? []) {
    const pid = (row as { post_id: string }).post_id;
    likesMap.set(pid, (likesMap.get(pid) ?? 0) + 1);
  }

  const commentsMap = new Map<string, number>();
  for (const row of commentRows ?? []) {
    const pid = (row as { post_id: string }).post_id;
    commentsMap.set(pid, (commentsMap.get(pid) ?? 0) + 1);
  }

  return normalizePosts(rows, likesMap, commentsMap);
}

export async function getHomePosts(): Promise<{
  featured: PublicPost[];
  latest: PublicPost[];
}> {
  const supabase = createPublicClient();
  if (!supabase) {
    return { featured: [], latest: [] };
  }

  const { data } = await supabase
    .from("posts")
    .select(POST_WITH_AUTHOR_SELECT)
    .eq("status", "published")
    .eq("is_hidden", false)
    .order("published_at", { ascending: false })
    .limit(18);

  const posts = await attachEngagementCounts(data);
  const flaggedFeatured = posts.filter((p) => p.is_featured).slice(0, 3);
  const featured = flaggedFeatured.length > 0 ? flaggedFeatured : posts.slice(0, 2);
  const featuredIds = new Set(featured.map((p) => p.id));
  const latest = posts.filter((p) => !featuredIds.has(p.id)).slice(0, 12);

  return { featured, latest };
}

export async function getPostsByCategory(
  categorySlug: CategorySlug
): Promise<PublicPost[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("posts")
    .select(POST_WITH_AUTHOR_SELECT)
    .eq("status", "published")
    .eq("is_hidden", false)
    .eq("category_slug", categorySlug)
    .order("published_at", { ascending: false })
    .limit(24);

  return attachEngagementCounts(data);
}

export const getPublishedPostBySlug = cache(
  async (slug: string): Promise<PublicPost | null> => {
    const supabase = createPublicClient();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from("posts")
      .select(POST_WITH_AUTHOR_SELECT)
      .eq("slug", slug)
      .eq("status", "published")
      .eq("is_hidden", false)
      .maybeSingle();

    if (error || !data) return null;
    const normalized = normalizePosts([data]);
    return normalized[0] ?? null;
  }
);

export async function getRelatedPosts(
  categorySlug: CategorySlug,
  excludePostId: string
): Promise<PublicPost[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("posts")
    .select(POST_WITH_AUTHOR_SELECT)
    .eq("status", "published")
    .eq("is_hidden", false)
    .eq("category_slug", categorySlug)
    .neq("id", excludePostId)
    .order("published_at", { ascending: false })
    .limit(3);

  return attachEngagementCounts(data);
}

export async function getWriterProfileAndPosts(username: string): Promise<{
  writer: AuthorSummary | null;
  posts: PublicPost[];
}> {
  const supabase = createPublicClient();
  if (!supabase) return { writer: null, posts: [] };

  const { data: writerData } = await supabase
    .from("profiles")
    .select("id, username, full_name, avatar_url, bio, role")
    .eq("username", username)
    .maybeSingle<AuthorSummary>();

  if (!writerData) {
    return { writer: null, posts: [] };
  }

  const { data: postRows } = await supabase
    .from("posts")
    .select(POST_WITH_AUTHOR_SELECT)
    .eq("author_id", writerData.id)
    .eq("status", "published")
    .eq("is_hidden", false)
    .order("published_at", { ascending: false })
    .limit(30);

  return {
    writer: writerData,
    posts: await attachEngagementCounts(postRows),
  };
}

export async function getRssPosts(limit = 30): Promise<PublicPost[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("posts")
    .select(POST_WITH_AUTHOR_SELECT)
    .eq("status", "published")
    .eq("is_hidden", false)
    .order("published_at", { ascending: false })
    .limit(limit);

  return attachEngagementCounts(data);
}

export async function getSitemapData(): Promise<{
  posts: { slug: string; updated_at: string }[];
  writers: { username: string; updated_at: string }[];
}> {
  const supabase = createPublicClient();
  if (!supabase) return { posts: [], writers: [] };

  const [{ data: postRows }, { data: writerRows }] = await Promise.all([
    supabase
      .from("posts")
      .select("slug, updated_at")
      .eq("status", "published")
      .eq("is_hidden", false)
      .order("published_at", { ascending: false })
      .limit(500),
    supabase
      .from("profiles")
      .select("username, updated_at")
      .in("role", ["writer", "editor", "admin"])
      .eq("is_suspended", false)
      .limit(500),
  ]);

  return {
    posts: (postRows ?? []) as { slug: string; updated_at: string }[],
    writers: (writerRows ?? []) as { username: string; updated_at: string }[],
  };
}
