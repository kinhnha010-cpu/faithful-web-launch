import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { genealogyEntries } from "@/lib/genealogy";
import { extractBase } from "@/lib/site-content";

vi.mock("@tanstack/react-start",()=>({createServerFn:()=>({middleware(){return this;},inputValidator(){return this;},handler(fn:unknown){return fn;}})}));
vi.mock("@/integrations/supabase/auth-middleware",()=>({requireSupabaseAuth:{}}));
import { saveGenealogy } from "@/lib/genealogy.functions";

const data=genealogyEntries(extractBase(readFileSync("public/thinh-gia.html","utf8")));
type Invoke=(arg:{data:typeof data;context:{userId:string;supabase:{rpc:ReturnType<typeof vi.fn>;from:ReturnType<typeof vi.fn>}}})=>Promise<typeof data>;
const invoke=saveGenealogy as unknown as Invoke;
describe("Genealogy admin authorization",()=>{
  it("rejects non-admins before reading or changing site content",async()=>{
    const from=vi.fn(),rpc=vi.fn().mockResolvedValue({data:false,error:null});
    await expect(invoke({data,context:{userId:"regular-user",supabase:{rpc,from}}})).rejects.toThrow("Bạn không có quyền sửa gia phả.");
    expect(rpc).toHaveBeenCalledWith("has_role",{_user_id:"regular-user",_role:"admin"});
    expect(from).not.toHaveBeenCalled();
  });
  it("preserves existing member, image and text edits when an admin saves the tree",async()=>{
    const existing={texts:{old:"new"},images:{"0":{src:"image.png"}},N:[{oc:"Thịnh Hoành"}]};
    const single=vi.fn().mockResolvedValueOnce({data:{data:existing},error:null}).mockResolvedValueOnce({data:{id:"main"},error:null});
    const chain:{select:ReturnType<typeof vi.fn>;eq:ReturnType<typeof vi.fn>;single:ReturnType<typeof vi.fn>;update:ReturnType<typeof vi.fn>}={select:vi.fn(),eq:vi.fn(),single,update:vi.fn()};
    chain.select.mockReturnValue(chain);chain.eq.mockReturnValue(chain);chain.update.mockReturnValue(chain);
    const from=vi.fn().mockReturnValue(chain),rpc=vi.fn().mockResolvedValue({data:true,error:null});
    await invoke({data,context:{userId:"admin-user",supabase:{rpc,from}}});
    const saved=chain.update.mock.calls[0]?.[0] as {data:typeof existing & {genealogy:typeof data}};
    expect(saved.data).toEqual({...existing,genealogy:data});
  });
});