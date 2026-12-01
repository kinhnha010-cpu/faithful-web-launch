import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { adminQuery } from "@/lib/admin-content";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  pendingMs: 0,
  pendingComponent: () => <div role="status" className="flex min-h-screen items-center justify-center bg-background text-muted-foreground">Đang mở trang quản trị…</div>,
  beforeLoad: async ({ context, location }) => {
    // Start the RLS-protected reads during user verification, not after another network round trip.
    // Prefetch cannot render the page or bypass the unchanged verified-user guard below.
    const [{ data }] = await Promise.all([
      supabase.auth.getUser(),
      location.pathname === "/quan-tri" ? context.queryClient.prefetchQuery(adminQuery) : Promise.resolve(),
    ]);
    if (!data.user) throw redirect({ to: "/dang-nhap" });
  },
  component: () => <Outlet />,
});
