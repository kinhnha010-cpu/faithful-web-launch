import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createGenealogy, type FamilyNode } from "@/lib/genealogy";
import { extractBase } from "@/lib/site-content";

const original = readFileSync("public/thinh-gia.html", "utf8");
const data = extractBase(original);
const model = createGenealogy(data);
function flatten(n: FamilyNode): FamilyNode[] { return [n, ...n.children.flatMap(flatten)]; }
const connected = flatten(model.root);
const all = [...connected, ...model.unresolved.flatMap(g => g.members.flatMap(flatten))];
const byName = (name: string) => all.find(n => n.name === name);

describe("Source-backed merged genealogy", () => {
  it("merges Nguyên Bảo once across both seasons under Hoành", () => {
    expect(all.filter(n => n.name === "Thịnh Nguyên Bảo")).toHaveLength(1);
    expect(byName("Thịnh Nguyên Bảo")?.seasons).toEqual([1, 2]);
    expect(byName("Thịnh Hoành")?.children.map(n => n.name)).toEqual(["Thịnh Nguyên Bảo", "Thịnh Minh Châu", "Thịnh Nguyên Từ Thạch"]);
  });
  it("keeps the four Đại phòng children under Nguyên Bảo in file order", () => {
    expect(byName("Thịnh Nguyên Bảo")?.children.map(n => n.name)).toEqual([
      "Thịnh Thanh Quân", "Thịnh Thanh Ngạn", "Thịnh Vân Yên", "Thịnh Vân Khuê",
    ]);
  });
  it("corrects Khắc Suy using the Đ345 export without confusing performer names", () => {
    expect(byName("Thịnh Hoài")?.children.map(n => n.name)).toContain("Thịnh Khắc Suy");
    expect(all.some(n => n.name === "Thịnh Khắc Duy")).toBe(false);
    expect(byName("Thịnh Thiên Khải")?.generation).toBe(5);
  });
  it("does not duplicate Nhị phòng children or put Tam phòng under Chính hệ", () => {
    expect(all.filter(n => n.name === "Thịnh Thanh Giản")).toHaveLength(1);
    expect(connected.some(n => n.name === "Thịnh Thanh Giản")).toBe(false);
    expect(model.unresolved.find(g => g.label.includes("Tam phòng"))?.members.map(n => n.name)).toEqual([
      "Thịnh Vân Niên Loan", "Thịnh Thanh Luân",
    ]);
    expect(model.unresolved.find(g => g.label.includes("Tam phòng"))?.label).toContain("Chi 2");
  });
  it("places Từ Thạch as adopted son under Hoành and Nguyên Anh as confirmed by the owner", () => {
    expect(byName("Thịnh Hoành")?.children.map(n => n.name)).toContain("Thịnh Nguyên Từ Thạch");
    expect(byName("Thịnh Nguyên Từ Thạch")?.note).toBe("Nghĩa công tử · Đại phòng · Thịnh Hoành & Hầu Nguyên Anh");
    expect(byName("Thịnh Nguyên Từ Thạch")?.partners.map(p => p.name)).toEqual(["Ngạch Siêu Tân Tinh"]);
    expect(all.some(n => ["Thịnh Nguyên Quang", "Thịnh Nguyên Thời", "Thịnh Vân Thời Nghi"].includes(n.name))).toBe(false);
  });
  it("covers every named profile from both season files as a member or partner", () => {
    const displayed = new Set(all.flatMap(n => [n.name, ...n.partners.map(p => p.name)]));
    for (const row of [...(data.D["N"] as Record<string, string>[]), ...data.N]) {
      const name = row["oc"];
      if (name) expect(displayed.has(name === "Thịnh Khắc Duy" ? "Thịnh Khắc Suy" : name)).toBe(true);
    }
  });
});