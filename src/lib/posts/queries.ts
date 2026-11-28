import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { CategorySlug } from "@/i18n";

export type PostStatus = "draft" | "pending" | "published" | "rejected";

export interface PostRecord {
  id: string;
  author_id: string;
  category_slug: CategorySlug;
  title: string;
  slug: string;
  excerpt: string;
  content_html: string;
  cover_image_url: string | null;
  tags: string[];
  sources: string[];
  status: PostStatus;
  is_featured: boolean;
  is_hidden: boolean;
  rejection_reason: string | null;
  reading_time_minutes: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export async function getEditablePostById(id: string): Promise<PostRecord | null> {
  const supabase = await createClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("posts")
    .select("*")
    .eq("id", id)
    .maybeSingle<PostRecord>();

  if (error || !data) return null;
  return data;
}

export async function getMyPosts(userId: string): Promise<PostRecord[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("posts")
    .select("*")
    .eq("author_id", userId)
    .order("updated_at", { ascending: false });

  if (error || !data) return [];
  return data as PostRecord[];
}
