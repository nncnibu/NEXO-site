import { useGetRecentActivity } from "@workspace/api-client-react";
import ContentGrid from "@/components/ContentGrid";
import { Bell } from "lucide-react";

export default function NotificationsPage() {
  const { data, isLoading } = useGetRecentActivity();
  return (
    <div className="px-4 md:px-8 py-5 md:py-8 max-w-7xl mx-auto">
      <header className="mb-6 flex items-center gap-3">
        <Bell className="w-6 h-6 text-rose-400" />
        <h1 className="text-3xl md:text-4xl font-bold text-zinc-50 tracking-tight">
          Activity
        </h1>
      </header>
      <p className="text-zinc-500 mb-6">
        New work from creators you follow, plus replies on your uploads.
      </p>
      <ContentGrid
        items={data}
        isLoading={isLoading}
        emptyTitle="Nothing new tonight"
        emptyBody="Follow creators to see their latest releases here."
      />
    </div>
  );
}
