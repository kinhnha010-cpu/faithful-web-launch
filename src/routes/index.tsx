import coverAsset from "@/assets/thinh-gia-cover.jpg.asset.json";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { buildHtml, fetchOriginal, resolveImageUrls, IMAGE_BUCKET, type SiteData } from "@/lib/site-content";
import { Button } from "@/components/ui/button";

// The original HTML stays byte-for-byte in public/thinh-gia.html; saved admin edits are applied on top.
export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Thịnh Gia – 盛家" }, { name: "description", content: "Gia phong, gia phả và tộc nhân Thịnh Gia qua các thế hệ." }, { property: "og:title", content: "Thịnh Gia – 盛家" }, { property: "og:description", content: "Gia phong, gia phả và tộc nhân Thịnh Gia qua các thế hệ." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, { property: "og:image", content: coverAsset.url }, { property: "og:image:width", content: "1200" }, { property: "og:image:height", content: "630" }, { name: "twitter:image", content: coverAsset.url }] }),
  component: Index,
});

function Index() {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const navigate = useNavigate();
  // The footer button inside the page asks this window to open sign-in / admin.
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== location.origin) return;
      const to = (e.data as { tgNav?: string } | null)?.tgNav;
      if (to === "/dang-nhap" || to === "/quan-tri") navigate({ to });
    };
    addEventListener("message", onMsg);
    return () => removeEventListener("message", onMsg);
  }, [navigate]);
  useEffect(() => {
    let url = "";
    let active = true;
    let imageUrls: Record<string, string> = {};
    setFailed(false);
    (async () => {
      const [html, res, auth] = await Promise.all([
        fetchOriginal(),
        supabase.from("site_content").select("data").eq("id", "main").maybeSingle(),
        supabase.auth.getSession(),
      ]);
      if (res.error || auth.error) throw new Error("Không tải được nội dung trang.");
      const data = (res.data?.data ?? {}) as SiteData;
      const urls = await resolveImageUrls(data, async (p) => (await supabase.storage.from(IMAGE_BUCKET).download(p)).data);
      imageUrls = urls;
      if (!active) { Object.values(urls).forEach((u) => URL.revokeObjectURL(u)); return; }
      url = URL.createObjectURL(new Blob([buildHtml(html, data, { entry: auth.data.session ? "admin" : "login", urls })], { type: "text/html" }));
      setSrc(url);
    })().catch(() => { if (active) setFailed(true); });
    return () => { active = false; if (url) URL.revokeObjectURL(url); Object.values(imageUrls).forEach((u) => URL.revokeObjectURL(u)); };
  }, [attempt]);
  if (!src) return <div role={failed ? "alert" : "status"} className="fixed inset-0 flex flex-col items-center justify-center gap-3 bg-primary text-primary-foreground">{failed ? <><p>Không tải được trang. Vui lòng thử lại.</p><Button variant="secondary" onClick={() => setAttempt((n) => n + 1)}>Thử lại</Button></> : <><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-foreground/30 border-t-primary-foreground motion-reduce:animate-none" /><p>Đang tải Thịnh Gia…</p></>}</div>;
  return (
    <iframe src={src} title="Thịnh Gia – 盛家"
      style={{ position: "fixed", inset: 0, width: "100%", height: "100%", border: 0 }} />
  );
}
