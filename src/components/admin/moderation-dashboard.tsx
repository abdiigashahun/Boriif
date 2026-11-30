"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { getDictionary } from "@/i18n";
import { formatDate, stripHtml } from "@/lib/utils";
import { approvePostAction, rejectPostAction } from "@/lib/actions/posts";
import {
  adminDeleteCommentAction,
  adminDeletePostAction,
  changeUserRoleAction,
  deleteSupportMessageAction,
  resolveReportAction,
  resolveSupportMessageAction,
  toggleHidePostAction,
  toggleSuspendUserAction,
} from "@/lib/actions/admin";
import type {
  OpenReportItem,
  PendingPostItem,
  SupportMessageItem,
} from "@/lib/admin/queries";
import type { Profile, UserRole } from "@/lib/auth/session";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface ModerationDashboardProps {
  pendingPosts: PendingPostItem[];
  openReports: OpenReportItem[];
  users: Profile[];
  supportMessages: SupportMessageItem[];
  currentUserId: string;
  isAdmin: boolean;
}

const ROLES: UserRole[] = ["reader", "writer", "editor", "admin"];

export function ModerationDashboard({
  pendingPosts,
  openReports,
  users,
  supportMessages,
  currentUserId,
  isAdmin,
}: ModerationDashboardProps) {
  const dict = getDictionary("om");
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function runAction(fn: () => Promise<{ ok: boolean; error?: string }>) {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) {
        setErrorMsg(res.error ?? dict.common.errorTitle);
      }
    });
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">{dict.admin.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{dict.admin.subtitle}</p>
      </header>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {errorMsg}
        </div>
      )}

      <Tabs defaultValue="pending">
        <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
          <TabsTrigger value="pending">
            {dict.admin.pendingTab} ({pendingPosts.length})
          </TabsTrigger>
          <TabsTrigger value="reports">
            {dict.admin.reportsTab} ({openReports.length})
          </TabsTrigger>
          <TabsTrigger value="users">
            {dict.admin.usersTab} ({users.length})
          </TabsTrigger>
          <TabsTrigger value="support">
            {dict.admin.supportTab} (
            {supportMessages.filter((m) => m.status === "open").length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-4">
          {pendingPosts.length === 0 ? (
            <Card>
              <CardHeader>
                <CardDescription>{dict.admin.emptyPending}</CardDescription>
              </CardHeader>
            </Card>
          ) : (
            pendingPosts.map((post) => (
              <Card key={post.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="secondary">
                      {dict.categories[post.category_slug]?.name ?? post.category_slug}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(post.created_at, "om")}
                    </span>
                  </div>
                  <CardTitle className="mt-2">{post.title}</CardTitle>
                  <CardDescription>
                    <Link
                      href={`/writer/${post.author.username}`}
                      className="hover:underline"
                    >
                      {post.author.full_name || post.author.username} (@
                      {post.author.username})
                    </Link>
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  {post.excerpt && (
                    <p className="text-sm font-medium">{post.excerpt}</p>
                  )}
                  <p className="line-clamp-4 rounded-md bg-muted/60 p-3 text-sm text-muted-foreground">
                    {stripHtml(post.content_html)}
                  </p>

                  {rejectingId === post.id ? (
                    <div className="space-y-3 rounded-md border border-border p-3">
                      <Input
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder={dict.admin.rejectReasonPlaceholder}
                        maxLength={500}
                      />
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={isPending || rejectReason.trim().length < 5}
                          onClick={() => {
                            runAction(async () => {
                              const res = await rejectPostAction(
                                post.id,
                                rejectReason
                              );
                              if (res.ok) {
                                setRejectingId(null);
                                setRejectReason("");
                              }
                              return res;
                            });
                          }}
                        >
                          {dict.admin.confirmReject}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setRejectingId(null);
                            setRejectReason("");
                          }}
                        >
                          {dict.common.cancel}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        disabled={isPending}
                        onClick={() => runAction(() => approvePostAction(post.id))}
                      >
                        {dict.admin.approve}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isPending}
                        onClick={() => {
                          setRejectingId(post.id);
                          setRejectReason("");
                        }}
                      >
                        {dict.admin.reject}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        disabled={isPending}
                        onClick={() => runAction(() => adminDeletePostAction(post.id))}
                      >
                        {dict.admin.deletePost}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="reports" className="space-y-4">
          {openReports.length === 0 ? (
            <Card>
              <CardHeader>
                <CardDescription>{dict.admin.emptyReports}</CardDescription>
              </CardHeader>
            </Card>
          ) : (
            openReports.map((report) => (
              <Card key={report.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="destructive">
                        {dict.report.reasons[report.reason]}
                      </Badge>
                      <Badge variant="outline">
                        {dict.admin.targetTypes[report.target_type]}
                      </Badge>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(report.created_at, "om")}
                    </span>
                  </div>
                  <CardDescription className="pt-1">
                    {dict.admin.reporterLabel}:{" "}
                    {report.reporter.full_name || report.reporter.username} (@
                    {report.reporter.username})
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  {report.details && (
                    <p className="text-sm text-foreground">{report.details}</p>
                  )}

                  {report.post && (
                    <div className="rounded-md bg-muted/60 p-3 text-sm">
                      <Link
                        href={`/posts/${report.post.slug}`}
                        className="font-semibold hover:underline"
                      >
                        {report.post.title}
                      </Link>
                    </div>
                  )}

                  {report.comment && (
                    <div className="rounded-md bg-muted/60 p-3 text-sm">
                      {report.comment.body}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {report.post && (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isPending}
                          onClick={() =>
                            runAction(() =>
                              toggleHidePostAction(
                                report.post!.id,
                                !report.post!.is_hidden
                              )
                            )
                          }
                        >
                          {report.post.is_hidden
                            ? dict.admin.unhidePost
                            : dict.admin.hidePost}
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={isPending}
                          onClick={() =>
                            runAction(() => adminDeletePostAction(report.post!.id))
                          }
                        >
                          {dict.admin.deletePost}
                        </Button>
                      </>
                    )}

                    {report.comment && (
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={isPending}
                        onClick={() =>
                          runAction(() =>
                            adminDeleteCommentAction(report.comment!.id)
                          )
                        }
                      >
                        {dict.admin.deleteComment}
                      </Button>
                    )}

                    <Button
                      type="button"
                      size="sm"
                      disabled={isPending}
                      onClick={() =>
                        runAction(() => resolveReportAction(report.id, "resolved"))
                      }
                    >
                      {dict.admin.resolveReport}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isPending}
                      onClick={() =>
                        runAction(() => resolveReportAction(report.id, "dismissed"))
                      }
                    >
                      {dict.admin.dismissReport}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="users" className="space-y-4">
          {!isAdmin && (
            <p className="rounded-md border border-border bg-muted/50 px-4 py-2 text-xs text-muted-foreground">
              {dict.admin.adminOnlyRoleNotice}
            </p>
          )}

          {users.length === 0 ? (
            <Card>
              <CardHeader>
                <CardDescription>{dict.admin.emptyUsers}</CardDescription>
              </CardHeader>
            </Card>
          ) : (
            <div className="grid gap-3">
              {users.map((user) => {
                const isSelf = user.id === currentUserId;
                return (
                  <Card key={user.id}>
                    <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/writer/${user.username}`}
                            className="font-semibold hover:text-primary hover:underline"
                          >
                            {user.full_name || user.username}
                          </Link>
                          <Badge variant="secondary">{dict.roles[user.role]}</Badge>
                          <Badge
                            variant={user.is_suspended ? "destructive" : "outline"}
                          >
                            {user.is_suspended
                              ? dict.admin.suspendedBadge
                              : dict.admin.activeBadge}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          @{user.username} · {dict.editor.approvedProgress}:{" "}
                          {user.approved_posts_count}
                        </p>
                      </div>

                      {isAdmin && !isSelf && (
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            aria-label={`${dict.admin.changeRole} - ${user.username}`}
                            value={user.role}
                            disabled={isPending}
                            onChange={(e) =>
                              runAction(() =>
                                changeUserRoleAction(user.id, e.target.value)
                              )
                            }
                            className="h-9 rounded-md border border-input bg-background px-2.5 text-sm text-foreground"
                          >
                            {ROLES.map((r) => (
                              <option key={r} value={r}>
                                {dict.roles[r]}
                              </option>
                            ))}
                          </select>

                          <Button
                            type="button"
                            variant={user.is_suspended ? "outline" : "destructive"}
                            size="sm"
                            disabled={isPending}
                            onClick={() =>
                              runAction(() =>
                                toggleSuspendUserAction(user.id, !user.is_suspended)
                              )
                            }
                          >
                            {user.is_suspended
                              ? dict.admin.unsuspendUser
                              : dict.admin.suspendUser}
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="support" className="space-y-4">
          {supportMessages.length === 0 ? (
            <Card>
              <CardHeader>
                <CardDescription>{dict.admin.emptySupport}</CardDescription>
              </CardHeader>
            </Card>
          ) : (
            supportMessages.map((item) => (
              <Card key={item.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={item.status === "open" ? "destructive" : "success"}
                      >
                        {item.status === "open"
                          ? dict.admin.supportStatusOpen
                          : dict.admin.supportStatusResolved}
                      </Badge>
                      <span className="text-sm font-semibold">{item.subject}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(item.created_at, "om")}
                    </span>
                  </div>
                  <CardDescription>
                    {item.sender_name} ·{" "}
                    <a
                      href={`mailto:${item.sender_email}?subject=${encodeURIComponent(
                        `Re: ${item.subject}`
                      )}`}
                      className="text-primary underline"
                    >
                      {item.sender_email}
                    </a>
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="whitespace-pre-wrap rounded-md bg-muted/60 p-3 text-sm">
                    {item.message}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={item.status === "open" ? "default" : "outline"}
                      disabled={isPending}
                      onClick={() =>
                        runAction(() =>
                          resolveSupportMessageAction(
                            item.id,
                            item.status === "open" ? "resolved" : "open"
                          )
                        )
                      }
                    >
                      {item.status === "open"
                        ? dict.admin.resolveReport
                        : dict.admin.reopenSupport}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="text-destructive"
                      disabled={isPending}
                      onClick={() =>
                        runAction(() => deleteSupportMessageAction(item.id))
                      }
                    >
                      {dict.admin.deleteSupport}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
