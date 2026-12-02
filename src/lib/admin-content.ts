import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { ImageEdit, Row, SiteData } from "@/lib/site-content";

export type Work = { D: Record<string, unknown>; N: Row[]; texts: Record<string, string>; images: Record<string, ImageEdit>; genealogy?: NonNullable<SiteData["genealogy"]> };

// Shared by the auth gate and page loader: one request while authentication is checked.
export const adminQuery = queryOptions({
  queryKey: ["admin-content"],
  staleTime: 15_000,
  retry: 1,
  queryFn: async () => {
    const [session, roles, base, saved] = await Promise.all([
      supabase.auth.getSession(),
      supabase.from("user_roles").select("role").eq("role", "admin"),
      fetch("/thinh-gia-admin-base.json").then(async (response) => {
        if (!response.ok) throw new Error("Không tải được dữ liệu gốc.");
        return await response.json() as { D: Record<string, unknown>; N: Row[] };
      }),
      supabase.from("site_content").select("data").eq("id", "main").maybeSingle(),
    ]);
    if (session.error || roles.error || saved.error) throw new Error("Không tải được trang quản trị.");
    const data = (saved.data?.data ?? {}) as SiteData;
    return {
      email: session.data.session?.user.email ?? "",
      isAdmin: !!roles.data?.length,
      base: { ...base, texts: {}, images: {} } as Work,
      work: { D: data.D ?? base.D, N: data.N ?? base.N, texts: data.texts ?? {}, images: data.images ?? {}, ...(data.genealogy ? { genealogy: data.genealogy } : {}) } as Work,
    };
  },
});