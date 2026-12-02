import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { genealogyEntries } from "@/lib/genealogy";
import { familyEntriesSchema, removeFamilyEntry, type FamilyEntry } from "@/lib/genealogy-schema";
import { saveGenealogy } from "@/lib/genealogy.functions";
import type { Work } from "@/lib/admin-content";

export function GenealogyEditor({ work, onSaved }: { work: Work; onSaved: (entries: FamilyEntry[]) => void }) {
  const entries = useMemo(() => genealogyEntries(work), [work]);
  const [edit, setEdit] = useState<FamilyEntry | null>(null);
  const [remove, setRemove] = useState<FamilyEntry | null>(null);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const persist = useServerFn(saveGenealogy);
  const map = new Map(entries.map(e => [e.id, e]));
  const profiles = [...(Array.isArray(work.D["N"]) ? work.D["N"] as Record<string, string>[] : []), ...work.N];
  const names = [...new Set(profiles.map(r => r["oc"]).filter((n): n is string => !!n))];
  async function commit(next: FamilyEntry[]) {
    const parsed = familyEntriesSchema.safeParse(next);
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "Gia phả không hợp lệ."); return false; }
    setBusy(true);
    try { const result = await persist({ data: parsed.data }); onSaved(result); toast.success("Đã lưu gia phả."); return true; }
    catch { toast.error("Không lưu được gia phả. Vui lòng thử lại."); return false; }
    finally { setBusy(false); }
  }
  function add(parentId: string | null) {
    const parent = parentId ? map.get(parentId) : null;
    setEdit({ id: crypto.randomUUID(), name: "", profileName: "", parentId,
      generation: (parent?.generation ?? 0) + 1, seasons: [1, 2], partners: [], note: "",
      group: parentId ? "" : "Chưa nối cha mẹ", order: entries.filter(e => e.parentId === parentId).length,
      relationship: parentId ? "biological" : "unknown" });
  }
  function descendants(id: string): Set<string> {
    const ids = new Set([id]);
    let size = 0;
    while (size !== ids.size) { size = ids.size; for (const e of entries) if (e.parentId && ids.has(e.parentId)) ids.add(e.id); }
    return ids;
  }
  async function move(entry: FamilyEntry, delta: number) {
    const siblings = entries.filter(e => e.parentId === entry.parentId && e.group === entry.group).sort((a,b) => a.order-b.order);
    const i = siblings.findIndex(e => e.id === entry.id), j = i + delta;
    const other = siblings[j];
    if (!other) return;
    siblings[i] = other; siblings[j] = entry;
    const order = new Map(siblings.map((e, index) => [e.id, index]));
    await commit(entries.map(e => order.has(e.id) ? { ...e, order: order.get(e.id) ?? e.order } : e));
  }
  const shown = entries.filter(e => `${e.name} ${map.get(e.parentId ?? "")?.name ?? ""} ${e.group}`.toLocaleLowerCase("vi").includes(q.toLocaleLowerCase("vi")));
  const forbidden = edit ? descendants(edit.id) : new Set<string>();
  return <div className="space-y-4 pt-4">
    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
      <Input aria-label="Tìm trong gia phả" placeholder="Tìm tên, cha mẹ, phòng…" value={q} onChange={e => setQ(e.target.value)} />
      <Button disabled={busy} onClick={() => add(null)}><Plus className="size-4" />Thêm</Button>
    </div>
    <div className="divide-y rounded-md border bg-card">
      {shown.map(e => <div key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 p-3">
        <div className="min-w-0"><p className="break-words font-medium">{e.name}</p><p className="break-words text-xs text-muted-foreground">Đời {e.generation} · {e.parentId ? `${e.relationship === "adopted" ? "Nghĩa phụ/mẫu" : "Cha/mẹ"}: ${map.get(e.parentId)?.name ?? "Chưa nối"}` : e.group || "Tổ tiên gốc"}</p></div>
        <div className="flex flex-wrap justify-end gap-1">
          <Button size="icon" variant="ghost" title="Đưa lên" aria-label={`Đưa lên ${e.name}`} disabled={busy} onClick={() => move(e,-1)}><ArrowUp className="size-4" /></Button>
          <Button size="icon" variant="ghost" title="Đưa xuống" aria-label={`Đưa xuống ${e.name}`} disabled={busy} onClick={() => move(e,1)}><ArrowDown className="size-4" /></Button>
          <Button size="icon" variant="outline" title="Thêm con" aria-label={`Thêm con của ${e.name}`} disabled={busy} onClick={() => add(e.id)}><Plus className="size-4" /></Button>
          <Button size="icon" variant="outline" title="Sửa" aria-label={`Sửa ${e.name}`} disabled={busy} onClick={() => setEdit({...e})}><Pencil className="size-4" /></Button>
          <Button size="icon" variant="ghost" className="text-destructive" title="Xóa" aria-label={`Xóa ${e.name}`} disabled={busy || (!e.parentId && !e.group)} onClick={() => setRemove(e)}><Trash2 className="size-4" /></Button>
        </div>
      </div>)}
    </div>
    <Dialog open={!!edit} onOpenChange={open => !open && !busy && setEdit(null)}><DialogContent className="max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>{edit && map.has(edit.id) ? "Sửa gia phả" : "Thêm nhân vật vào cây"}</DialogTitle></DialogHeader>
      {edit && <div className="space-y-3">
        <div className="space-y-1"><Label htmlFor="tree-name">Họ tên</Label><Input id="tree-name" value={edit.name} onChange={e => setEdit({...edit,name:e.target.value})} /></div>
        <div className="space-y-1"><Label>Hồ sơ tộc nhân</Label><Select value={edit.profileName || "none"} onValueChange={v => setEdit({...edit,profileName:v === "none" ? "" : v})}><SelectTrigger aria-label="Hồ sơ tộc nhân"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Không liên kết hồ sơ</SelectItem>{names.map(n => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent></Select></div>
        <div className="grid grid-cols-2 gap-3"><div className="space-y-1"><Label htmlFor="tree-generation">Đời</Label><Input id="tree-generation" type="number" min={1} max={30} value={edit.generation} onChange={e => setEdit({...edit,generation:Number(e.target.value)})} /></div>
          <div className="space-y-1"><Label htmlFor="tree-order">Thứ tự nhánh</Label><Input id="tree-order" type="number" min={0} value={edit.order} onChange={e => setEdit({...edit,order:Number(e.target.value)})} /></div></div>
        <div className="space-y-1"><Label>Cha/mẹ trong cây</Label><Select disabled={!edit.parentId && !edit.group && map.has(edit.id)} value={edit.parentId ?? "none"} onValueChange={v => setEdit({...edit,parentId:v === "none" ? null : v,group:v === "none" ? "Chưa nối cha mẹ" : ""})}><SelectTrigger aria-label="Cha/mẹ trong cây"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Chưa nối cha mẹ</SelectItem>{entries.filter(e => !forbidden.has(e.id)).map(e => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1"><Label>Quan hệ</Label><Select value={edit.relationship} onValueChange={v => setEdit({...edit,relationship:v as FamilyEntry["relationship"]})}><SelectTrigger aria-label="Quan hệ"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="biological">Con ruột</SelectItem><SelectItem value="adopted">Nghĩa tử</SelectItem><SelectItem value="unknown">Chưa xác định</SelectItem></SelectContent></Select></div>
        {!edit.parentId && !!edit.group && <div className="space-y-1"><Label htmlFor="tree-group">Nhóm / phòng chưa nối</Label><Input id="tree-group" value={edit.group} onChange={e => setEdit({...edit,group:e.target.value})} /></div>}
        <div className="flex gap-4">{[1,2].map(s => <Label key={s} className="flex items-center gap-2"><Checkbox checked={edit.seasons.includes(s)} onCheckedChange={v => setEdit({...edit,seasons:v ? [...edit.seasons.filter(x=>x!==s),s].sort() : edit.seasons.filter(x=>x!==s)})} />Mùa {s}</Label>)}</div>
        <div className="space-y-2"><Label>Phối ngẫu</Label>{edit.partners.map((p,i) => <div key={i} className="grid grid-cols-[minmax(0,1fr)_80px_auto] gap-2"><Input aria-label={`Tên phối ngẫu ${i+1}`} value={p.name} onChange={e=>setEdit({...edit,partners:edit.partners.map((x,j)=>j===i?{...x,name:e.target.value}:x)})}/><Select value={String(p.season)} onValueChange={v=>setEdit({...edit,partners:edit.partners.map((x,j)=>j===i?{...x,season:Number(v)}:x)})}><SelectTrigger aria-label={`Mùa phối ngẫu ${i+1}`}><SelectValue/></SelectTrigger><SelectContent><SelectItem value="1">Mùa 1</SelectItem><SelectItem value="2">Mùa 2</SelectItem></SelectContent></Select><Button size="icon" variant="ghost" aria-label={`Bỏ phối ngẫu ${i+1}`} onClick={()=>setEdit({...edit,partners:edit.partners.filter((_,j)=>j!==i)})}><Trash2 className="size-4"/></Button></div>)}<Button size="sm" variant="outline" onClick={()=>setEdit({...edit,partners:[...edit.partners,{name:"",season:2}]})}><Plus className="size-4"/>Thêm phối ngẫu</Button></div>
        <div className="space-y-1"><Label htmlFor="tree-note">Ghi chú</Label><Textarea id="tree-note" value={edit.note} onChange={e=>setEdit({...edit,note:e.target.value})}/></div>
      </div>}
      <DialogFooter><Button variant="outline" disabled={busy} onClick={()=>setEdit(null)}>Hủy</Button><Button disabled={busy} onClick={async()=>{if(!edit)return;const next=map.has(edit.id)?entries.map(e=>e.id===edit.id?edit:e):[...entries,edit];if(await commit(next))setEdit(null);}}><Save className="size-4"/>{busy?"Đang lưu…":"Lưu gia phả"}</Button></DialogFooter>
    </DialogContent></Dialog>
    <Dialog open={!!remove} onOpenChange={open=>!open&&!busy&&setRemove(null)}><DialogContent><DialogHeader><DialogTitle>Xóa {remove?.name} khỏi cây?</DialogTitle></DialogHeader><p className="text-sm text-muted-foreground">Hồ sơ tộc nhân vẫn được giữ. Các con chuyển sang nhóm chưa nối cha mẹ.</p><DialogFooter><Button variant="outline" disabled={busy} onClick={()=>setRemove(null)}>Hủy</Button><Button variant="destructive" disabled={busy} onClick={async()=>{if(remove&&await commit(removeFamilyEntry(entries,remove.id)))setRemove(null);}}>Xóa khỏi cây</Button></DialogFooter></DialogContent></Dialog>
  </div>;
}