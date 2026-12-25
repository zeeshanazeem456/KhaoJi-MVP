import { redirect } from "next/navigation";

/** The home page moved to "/". Old links still work. */
export default function OldHome() {
  redirect("/");
}
