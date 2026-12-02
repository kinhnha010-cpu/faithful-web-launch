import { z } from "zod";

export const familyEntrySchema = z.object({
  id: z.string().min(1).max(160),
  name: z.string().trim().min(1, "Cần nhập họ tên.").max(160),
  profileName: z.string().max(160),
  parentId: z.string().max(160).nullable(),
  generation: z.number().int().min(1).max(30),
  order: z.number().int().min(0).max(10000),
  seasons: z.array(z.number().int().min(1).max(2)).max(2),
  partners: z.array(z.object({ name: z.string().trim().min(1).max(160), season: z.number().int().min(1).max(2) })).max(10),
  note: z.string().max(2000),
  group: z.string().max(240),
  relationship: z.enum(["biological", "adopted", "unknown"]),
});
export type FamilyEntry = z.infer<typeof familyEntrySchema>;
export const familyEntriesSchema = z.array(familyEntrySchema).min(1).max(1000).superRefine((entries, ctx) => {
  const ids = new Set(entries.map(e => e.id));
  if (ids.size !== entries.length) ctx.addIssue({ code: "custom", message: "Nhân vật bị trùng mã." });
  const map = new Map(entries.map(e => [e.id, e]));
  const roots = entries.filter(e => e.parentId === null && !e.group);
  if (roots.length !== 1) ctx.addIssue({ code: "custom", message: "Cây cần đúng một tổ tiên gốc." });
  for (const e of entries) {
    if (e.parentId && !ids.has(e.parentId)) ctx.addIssue({ code: "custom", message: "Cha/mẹ không còn trong cây." });
    const seen = new Set([e.id]);
    let parent = e.parentId;
    while (parent) {
      if (seen.has(parent)) { ctx.addIssue({ code: "custom", message: "Không thể đặt cha/mẹ vào nhánh con của chính mình." }); break; }
      seen.add(parent); parent = map.get(parent)?.parentId ?? null;
    }
  }
});

// Deleting a node keeps its descendants, moved into an explicitly unlinked group.
export function removeFamilyEntry(entries: FamilyEntry[], id: string): FamilyEntry[] {
  const node = entries.find(e => e.id === id);
  if (!node || (!node.parentId && !node.group)) throw new Error("Không thể xóa tổ tiên gốc; có thể sửa tên.");
  return entries.filter(e => e.id !== id).map(e => e.parentId === id
    ? { ...e, parentId: null, group: "Chưa nối cha mẹ", relationship: "unknown" as const }
    : e);
}