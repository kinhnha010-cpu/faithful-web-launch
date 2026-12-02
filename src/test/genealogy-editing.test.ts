import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { extractBase } from "@/lib/site-content";
import { createGenealogy, genealogyEntries } from "@/lib/genealogy";
import { familyEntriesSchema, removeFamilyEntry, type FamilyEntry } from "@/lib/genealogy-schema";

const base = extractBase(readFileSync("public/thinh-gia.html", "utf8"));
const entries = genealogyEntries(base);
describe("Editable genealogy", () => {
  it("adds a child under the chosen parent", () => {
    const child: FamilyEntry = { id:"new-child", name:"Thịnh An", profileName:"", parentId:"Thịnh Nguyên Bảo", generation:6, order:4, seasons:[2], partners:[], note:"", group:"", relationship:"biological" };
    const genealogy = familyEntriesSchema.parse([...entries, child]);
    const model = createGenealogy({...base, genealogy});
    expect(model.root.children[0]?.children[0]?.children[0]?.children[0]?.children.at(-1)?.name).toBe("Thịnh An");
  });
  it("changes names, partners and parent links in the displayed model", () => {
    const genealogy = entries.map(e=>e.id === "Thịnh Thanh Giản" ? {...e,name:"Thịnh Thanh Giản mới",parentId:"Thịnh Nguyên Bảo",group:"",partners:[{name:"Phối ngẫu mới",season:2}]} : e);
    const model = createGenealogy({...base,genealogy});
    const child = model.root.children[0]?.children[0]?.children[0]?.children[0]?.children.find(n=>n.id==="Thịnh Thanh Giản");
    expect(child?.name).toBe("Thịnh Thanh Giản mới");
    expect(child?.partners).toEqual([{name:"Phối ngẫu mới",season:2}]);
  });
  it("removes a node without deleting its descendants or member profiles", () => {
    const genealogy = removeFamilyEntry(entries,"Thịnh Nguyên Bảo");
    expect(genealogy.some(e=>e.id==="Thịnh Nguyên Bảo")).toBe(false);
    expect(genealogy.find(e=>e.id==="Thịnh Thanh Quân")?.parentId).toBeNull();
    expect(genealogy.find(e=>e.id==="Thịnh Thanh Quân")?.group).toBe("Chưa nối cha mẹ");
    expect(base.N.find(r=>r["oc"]==="Thịnh Nguyên Bảo")).toBeDefined();
    expect(familyEntriesSchema.safeParse(genealogy).success).toBe(true);
  });
  it("rejects cyclic ancestry and duplicate nodes", () => {
    expect(familyEntriesSchema.safeParse(entries.map(e=>e.id==="Thịnh Hoành"?{...e,parentId:"Thịnh Thanh Quân"}:e)).success).toBe(false);
    const first = entries[0];
    if (!first) throw new Error("Missing root");
    expect(familyEntriesSchema.safeParse([...entries,first]).success).toBe(false);
  });
  it("prevents deleting the root", () => {
    expect(()=>removeFamilyEntry(entries,"Thịnh Quân")).toThrow();
  });
});