import { redirect } from "next/navigation";
import { Ban, Hourglass } from "lucide-react";
import { supabaseServer } from "@/lib/supabase/server";
import { Logo } from "@/components/Logo";
import { LogoutButton } from "./LogoutButton";

export default async function PendingPage() {
  const supabase = await supabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("role,status,full_name").eq("id", user.id).single();
  if (profile?.status === "approved") redirect("/");
  const blocked = profile?.status === "blocked";
  const Icon = blocked ? Ban : Hourglass;

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 text-center">
      <Logo size={48} />
      <span className="mt-8 flex h-16 w-16 items-center justify-center rounded-full bg-red-light text-red">
        <Icon size={28} aria-hidden />
      </span>
      <h1 className="h1 mt-4">{blocked ? "This account is blocked" : "Almost there"}</h1>
      <p className="mt-2 max-w-sm text-ink-muted">
        {blocked
          ? "Contact the KhaoJi team to find out why and get it sorted."
          : `Thanks${profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}. The KhaoJi team is reviewing your ${profile?.role} account. Refresh this page once you're approved.`}
      </p>
      <div className="mt-6"><LogoutButton /></div>
    </div>
  );
}
