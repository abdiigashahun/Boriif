import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { CategorySlug } from "@/i18n";
import type { Profile } from "@/lib/auth/session";
import type { ReportReason } from "@/lib/reports/schemas";

export interface PendingPostItem {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content_html: string;
  category_slug: CategorySlug;
  created_at: string;
  author: {
    id: string;
    username: string;
    full_name: string;
  };
}

export interface OpenReportItem {
  id: string;
  target_type: "post" | "comment";
  post_id: string | null;
  comment_id: string | null;
  reason: ReportReason;
  details: string;
  created_at: string;
  reporter: {
    username: string;
    full_name: string;
  };
  post: {
    id: string;
    title: string;
    slug: string;
    is_hidden: boolean;
  } | null;
  comment: {
    id: string;
    body: string;
    is_hidden: boolean;
  } | null;
}

export interface SupportMessageItem {
  id: string;
  sender_name: string;
  sender_email: string;
  subject: string;
  message: string;
  status: "open" | "resolved";
  created_at: string;
}

function firstOrObj<T>(raw: T | T[] | null): T | null {
  if (!raw) return null;
  return Array.isArray(raw) ? (raw[0] ?? null) : raw;
}

export async function getModerationData(): Promise<{
  pendingPosts: PendingPostItem[];
  openReports: OpenReportItem[];
  users: Profile[];
  supportMessages: SupportMessageItem[];
}> {
  const supabase = await createClient();
  if (!supabase) {
    return { pendingPosts: [], openReports: [], users: [], supportMessages: [] };
  }

  const [
    { data: pendingRows },
    { data: reportRows },
    { data: userRows },
    { data: supportRows },
  ] = await Promise.all([
      supabase
        .from("posts")
        .select(
          `
          id,
          title,
          slug,
          excerpt,
          content_html,
          category_slug,
          created_at,
          author:profiles!author_id (
            id,
            username,
            full_name
          )
        `
        )
        .eq("status", "pending")
        .order("created_at", { ascending: true })
        .limit(50),
      supabase
        .from("reports")
        .select(
          `
          id,
          target_type,
          post_id,
          comment_id,
          reason,
          details,
          created_at,
          reporter:profiles!reporter_id (
            username,
            full_name
          ),
          post:posts!post_id (
            id,
            title,
            slug,
            is_hidden
          ),
          comment:comments!comment_id (
            id,
            body,
            is_hidden
          )
        `
        )
        .eq("status", "open")
        .order("created_at", { ascending: true })
        .limit(50),
      supabase
        .from("profiles")
        .select(
          "id, username, full_name, bio, avatar_url, role, approved_posts_count, accepted_rules_at, is_suspended, created_at, updated_at"
        )
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("support_messages")
        .select("id, sender_name, sender_email, subject, message, status, created_at")
        .order("status", { ascending: true })
        .order("created_at", { ascending: false })
        .limit(100),
    ]);

  const pendingPosts: PendingPostItem[] = (pendingRows ?? []).map((row) => {
    const author = firstOrObj(
      row.author as
        | { id: string; username: string; full_name: string }
        | { id: string; username: string; full_name: string }[]
        | null
    );
    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      excerpt: row.excerpt,
      content_html: row.content_html,
      category_slug: row.category_slug as CategorySlug,
      created_at: row.created_at,
      author: {
        id: author?.id ?? "",
        username: author?.username ?? "boriif",
        full_name: author?.full_name ?? "Boriif",
      },
    };
  });

  const openReports: OpenReportItem[] = (reportRows ?? []).map((row) => {
    const reporter = firstOrObj(
      row.reporter as
        | { username: string; full_name: string }
        | { username: string; full_name: string }[]
        | null
    );
    const post = firstOrObj(
      row.post as
        | { id: string; title: string; slug: string; is_hidden: boolean }
        | { id: string; title: string; slug: string; is_hidden: boolean }[]
        | null
    );
    const comment = firstOrObj(
      row.comment as
        | { id: string; body: string; is_hidden: boolean }
        | { id: string; body: string; is_hidden: boolean }[]
        | null
    );

    return {
      id: row.id,
      target_type: row.target_type as "post" | "comment",
      post_id: row.post_id,
      comment_id: row.comment_id,
      reason: row.reason as ReportReason,
      details: row.details,
      created_at: row.created_at,
      reporter: {
        username: reporter?.username ?? "boriif",
        full_name: reporter?.full_name ?? "Boriif",
      },
      post,
      comment,
    };
  });

  return {
    pendingPosts,
    openReports,
    users: (userRows ?? []) as Profile[],
    supportMessages: (supportRows ?? []) as SupportMessageItem[],
  };
}
