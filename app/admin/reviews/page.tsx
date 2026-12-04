import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import ReviewModeration from "@/components/admin/ReviewModeration";

export default async function AdminReviewsPage() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") redirect("/");
  return <ReviewModeration />;
}
