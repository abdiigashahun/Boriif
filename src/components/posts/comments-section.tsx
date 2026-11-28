"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { MessageSquareReply, Trash2 } from "lucide-react";
import { getDictionary } from "@/i18n";
import { formatDate } from "@/lib/utils";
import {
  createCommentAction,
  deleteCommentAction,
} from "@/lib/actions/interactions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ReportButton } from "@/components/posts/report-button";

export interface CommentItem {
  id: string;
  post_id: string;
  author_id: string;
  parent_id: string | null;
  body: string;
  created_at: string;
  author: {
    id: string;
    username: string;
    full_name: string;
    avatar_url: string | null;
  };
  replies: CommentItem[];
}

interface CommentsSectionProps {
  postId: string;
  postSlug: string;
  comments: CommentItem[];
  currentUserId: string | null;
  isModerator: boolean;
  isSuspended: boolean;
}

export function CommentsSection({
  postId,
  postSlug,
  comments,
  currentUserId,
  isModerator,
  isSuspended,
}: CommentsSectionProps) {
  const dict = getDictionary("om");
  const [body, setBody] = useState("");
  const [replyToId, setReplyToId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function submitTopLevel(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim() || isPending) return;
    setErrorMsg(null);

    startTransition(async () => {
      const res = await createCommentAction({
        postId,
        postSlug,
        parentId: null,
        body,
      });
      if (!res.ok) {
        setErrorMsg(res.error ?? dict.common.errorTitle);
        return;
      }
      setBody("");
    });
  }

  function submitReply(e: React.FormEvent, parentId: string) {
    e.preventDefault();
    if (!replyBody.trim() || isPending) return;
    setErrorMsg(null);

    startTransition(async () => {
      const res = await createCommentAction({
        postId,
        postSlug,
        parentId,
        body: replyBody,
      });
      if (!res.ok) {
        setErrorMsg(res.error ?? dict.common.errorTitle);
        return;
      }
      setReplyBody("");
      setReplyToId(null);
    });
  }

  function handleDelete(commentId: string) {
    startTransition(async () => {
      await deleteCommentAction(commentId, postSlug);
    });
  }

  return (
    <section aria-labelledby="comments-heading" className="space-y-6">
      <h2 id="comments-heading" className="text-2xl font-bold tracking-tight">
        {dict.post.commentsTitle}
      </h2>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-2 text-sm text-destructive"
        >
          {errorMsg}
        </div>
      )}

      {!currentUserId ? (
        <div className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
          {dict.post.signInToComment}{" "}
          <Link
            href={`/auth/sign-in?next=/posts/${postSlug}`}
            className="font-medium text-primary hover:underline"
          >
            {dict.nav.signIn}
          </Link>
        </div>
      ) : isSuspended ? (
        <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          {dict.auth.suspendedNotice}
        </div>
      ) : (
        <form onSubmit={submitTopLevel} className="space-y-3">
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={1500}
            rows={3}
            placeholder={dict.post.commentPlaceholder}
            aria-label={dict.post.commentsTitle}
            required
          />
          <Button type="submit" disabled={isPending || body.trim().length < 2}>
            {isPending ? dict.common.loading : dict.post.postComment}
          </Button>
        </form>
      )}

      {comments.length === 0 ? (
        <p className="text-sm text-muted-foreground">{dict.post.noComments}</p>
      ) : (
        <div className="space-y-5">
          {comments.map((comment) => {
            const authorName =
              comment.author.full_name || comment.author.username;
            const canDelete =
              currentUserId === comment.author_id || isModerator;

            return (
              <div
                key={comment.id}
                className="space-y-3 rounded-xl border border-border bg-card p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <Link
                    href={`/writer/${comment.author.username}`}
                    className="flex items-center gap-2.5"
                  >
                    <Avatar className="size-8">
                      {comment.author.avatar_url && (
                        <AvatarImage
                          src={comment.author.avatar_url}
                          alt={authorName}
                        />
                      )}
                      <AvatarFallback className="text-xs">
                        {authorName.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-semibold">{authorName}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(comment.created_at, "om")}
                      </p>
                    </div>
                  </Link>

                  <div className="flex items-center gap-1">
                    {currentUserId && !isSuspended && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setReplyToId(replyToId === comment.id ? null : comment.id)
                        }
                      >
                        <MessageSquareReply className="size-3.5" />
                        {dict.post.replyButton}
                      </Button>
                    )}
                    <ReportButton
                      targetType="comment"
                      targetId={comment.id}
                      postSlug={postSlug}
                      isAuthenticated={Boolean(currentUserId)}
                      isSuspended={isSuspended}
                      compact
                    />
                    {canDelete && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        onClick={() => handleDelete(comment.id)}
                        disabled={isPending}
                      >
                        <Trash2 className="size-3.5" />
                        <span className="sr-only">{dict.post.deleteComment}</span>
                      </Button>
                    )}
                  </div>
                </div>

                <p className="whitespace-pre-wrap text-sm leading-relaxed">
                  {comment.body}
                </p>

                {replyToId === comment.id && (
                  <form
                    onSubmit={(e) => submitReply(e, comment.id)}
                    className="space-y-2 border-t border-border pt-3"
                  >
                    <Textarea
                      value={replyBody}
                      onChange={(e) => setReplyBody(e.target.value)}
                      maxLength={1500}
                      rows={2}
                      placeholder={dict.post.replyPlaceholder}
                      required
                    />
                    <div className="flex items-center gap-2">
                      <Button
                        type="submit"
                        size="sm"
                        disabled={isPending || replyBody.trim().length < 2}
                      >
                        {dict.post.replyButton}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setReplyToId(null);
                          setReplyBody("");
                        }}
                      >
                        {dict.post.cancelButton}
                      </Button>
                    </div>
                  </form>
                )}

                {comment.replies.length > 0 && (
                  <div className="space-y-3 border-l-2 border-border pl-4 pt-2">
                    {comment.replies.map((reply) => {
                      const replyAuthor =
                        reply.author.full_name || reply.author.username;
                      const canDeleteReply =
                        currentUserId === reply.author_id || isModerator;

                      return (
                        <div key={reply.id} className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <Link
                              href={`/writer/${reply.author.username}`}
                              className="flex items-center gap-2"
                            >
                              <Avatar className="size-6">
                                {reply.author.avatar_url && (
                                  <AvatarImage
                                    src={reply.author.avatar_url}
                                    alt={replyAuthor}
                                  />
                                )}
                                <AvatarFallback className="text-[10px]">
                                  {replyAuthor.slice(0, 2).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <span className="text-xs font-semibold">
                                {replyAuthor}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {formatDate(reply.created_at, "om")}
                              </span>
                            </Link>

                            <div className="flex items-center gap-1">
                              <ReportButton
                                targetType="comment"
                                targetId={reply.id}
                                postSlug={postSlug}
                                isAuthenticated={Boolean(currentUserId)}
                                isSuspended={isSuspended}
                                compact
                              />
                              {canDeleteReply && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="text-destructive"
                                  onClick={() => handleDelete(reply.id)}
                                  disabled={isPending}
                                >
                                  <Trash2 className="size-3.5" />
                                  <span className="sr-only">
                                    {dict.post.deleteComment}
                                  </span>
                                </Button>
                              )}
                            </div>
                          </div>
                          <p className="whitespace-pre-wrap text-sm leading-relaxed">
                            {reply.body}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
