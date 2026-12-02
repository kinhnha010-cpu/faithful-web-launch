import { readFileSync } from "node:fs";
import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GenealogyEditor } from "@/components/genealogy-editor";
import { extractBase } from "@/lib/site-content";
import type { FamilyEntry } from "@/lib/genealogy-schema";
import type { Work } from "@/lib/admin-content";

const { persist } = vi.hoisted(() => ({ persist: vi.fn(async ({data}:{data:FamilyEntry[]})=>data) }));
vi.mock("@tanstack/react-start", () => ({useServerFn:()=>persist}));
vi.mock("@/lib/genealogy.functions", () => ({saveGenealogy:()=>{}}));
vi.mock("sonner",()=>({toast:{success:vi.fn(),error:vi.fn()}}));
afterEach(()=>{cleanup();persist.mockClear();});
const base = extractBase(readFileSync("public/thinh-gia.html","utf8"));

describe("Admin genealogy editing controls",()=>{
  it("adds, renames and deletes a child while passing the complete tree to persistence",async()=>{
    let work:Work={...base,texts:{},images:{}};
    const onSaved=(genealogy:FamilyEntry[])=>{work={...work,genealogy};view.rerender(<GenealogyEditor work={work} onSaved={onSaved}/>);};
    const view=render(<GenealogyEditor work={work} onSaved={onSaved}/>);
    fireEvent.click(screen.getByRole("button",{name:"Thêm con của Thịnh Nguyên Bảo"}));
    fireEvent.change(screen.getByLabelText("Họ tên"),{target:{value:"Thịnh Kiểm Thử"}});
    fireEvent.click(screen.getByRole("button",{name:"Lưu gia phả"}));
    await waitFor(()=>expect(work.genealogy?.find(e=>e.name==="Thịnh Kiểm Thử")?.parentId).toBe("Thịnh Nguyên Bảo"));
    fireEvent.click(screen.getByRole("button",{name:"Sửa Thịnh Kiểm Thử"}));
    fireEvent.change(screen.getByLabelText("Họ tên"),{target:{value:"Thịnh Đã Sửa"}});
    fireEvent.click(screen.getByRole("button",{name:"Lưu gia phả"}));
    await waitFor(()=>expect(work.genealogy?.some(e=>e.name==="Thịnh Đã Sửa")).toBe(true));
    fireEvent.click(screen.getByRole("button",{name:"Xóa Thịnh Đã Sửa"}));
    fireEvent.click(screen.getByRole("button",{name:"Xóa khỏi cây"}));
    await waitFor(()=>expect(work.genealogy?.some(e=>e.name==="Thịnh Đã Sửa")).toBe(false));
    expect(persist).toHaveBeenCalledTimes(3);
    expect(work.genealogy?.some(e=>e.id==="Thịnh Nguyên Bảo")).toBe(true);
  },20000);
});