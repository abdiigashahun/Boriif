import Link from "next/link";
import { getDictionary } from "@/i18n";
import { getCurrentSession } from "@/lib/auth/session";
import { signOutAction } from "@/lib/actions/auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

export async function UserNav() {
  const dict = getDictionary("om");
  const session = await getCurrentSession();

  if (!session) {
    return (
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/auth/sign-in">{dict.nav.signIn}</Link>
        </Button>
        <Button asChild size="sm">
          <Link href="/auth/sign-up">{dict.nav.signUp}</Link>
        </Button>
      </div>
    );
  }

  const displayName =
    session.profile?.full_name || session.profile?.username || session.email || "U";
  const initials = displayName.slice(0, 2).toUpperCase();
  const isModerator =
    session.profile?.role === "editor" || session.profile?.role === "admin";

  return (
    <div className="flex items-center gap-2">
      <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
        <Link href="/my-posts">{dict.nav.myPosts}</Link>
      </Button>
      {isModerator && (
        <Button asChild variant="ghost" size="sm">
          <Link href="/admin">{dict.nav.admin}</Link>
        </Button>
      )}
      <Button asChild variant="outline" size="sm">
        <Link href="/settings" className="flex items-center gap-2">
          <Avatar className="size-5">
            {session.profile?.avatar_url && (
              <AvatarImage src={session.profile.avatar_url} alt={displayName} />
            )}
            <AvatarFallback className="text-[10px]">{initials}</AvatarFallback>
          </Avatar>
          <span className="hidden sm:inline">{dict.nav.profile}</span>
        </Link>
      </Button>
      <form action={signOutAction}>
        <Button type="submit" variant="ghost" size="sm">
          {dict.nav.signOut}
        </Button>
      </form>
    </div>
  );
}
