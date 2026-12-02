import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { familyEntriesSchema } from "./genealogy-schema";

export const saveGenealogy = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => familyEntriesSchema.parse(input))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (role.error || !role.data) throw new Error("Bạn không có quyền sửa gia phả.");
    const current = await context.supabase.from("site_content").select("data").eq("id", "main").single();
    if (current.error) throw new Error("Không tải được nội dung hiện tại.");
    const content = current.data.data && typeof current.data.data === "object" && !Array.isArray(current.data.data) ? current.data.data : {};
    const result = await context.supabase.from("site_content").update({
      data: { ...content, genealogy: data }, updated_at: new Date().toISOString(),
    }).eq("id", "main").select("id").single();
    if (result.error) throw new Error("Không lưu được gia phả.");
    return data;
  });