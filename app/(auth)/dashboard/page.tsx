import { redirect } from "next/navigation";

/**
 * Sprint 7: the generic Dashboard is gone — the workspace now opens on the
 * Weekly Campaign Agent. Old bookmarks and links to /dashboard keep working
 * and land there.
 */
export default function DashboardPage() {
  redirect("/campaigns");
}
