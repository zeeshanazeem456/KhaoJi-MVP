"use client";
import { supabaseBrowser } from "@/lib/supabase/client";

export function LogoutButton() {
  return (
    <button
      className="btn-secondary"
      onClick={async () => {
        await supabaseBrowser().auth.signOut();
        window.location.replace("/login");
      }}
    >
      Log out
    </button>
  );
}
