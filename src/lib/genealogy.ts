import type { Row, SiteData } from "./site-content";

export type FamilyNode = {
  id: string;
  name: string;
  generation: number;
  seasons: number[];
  partners: { name: string; season: number }[];
  children: FamilyNode[];
  profiles: { season: number; row: Row }[];
  note: string;
};
export type FamilyGroup = { label: string; members: FamilyNode[] };
export type Genealogy = { root: FamilyNode; unresolved: FamilyGroup[] };

// Parent edges come from the original genealogy and the Đ345 biographies.
// Đ456 lists room membership, not missing parent names: never infer ancestry from a room.
const lineage: [string, string, number, string[]][] = [
  ["Thịnh Quân", "", 1, ["Chu Thê Lan"]],
  ["Thịnh Suy", "Thịnh Quân", 2, ["Vương Hà"]],
  ["Thịnh Lâm", "Thịnh Quân", 2, ["Lý Nguyệt"]],
  ["Thịnh Hoài", "Thịnh Suy", 3, ["Huỳnh Ninh Dạ"]],
  ["Thịnh Triết", "Thịnh Suy", 3, ["Vương Cơ"]],
  ["Thịnh Lâm Diễn", "Thịnh Lâm", 3, ["Túc Anh"]],
  ["Thịnh Nghiêm Phàm", "Thịnh Lâm", 3, ["Đàm Hân", "Thôi Thanh Liên"]],
  ["Thịnh Hoành", "Thịnh Hoài", 4, ["Hầu Bạng Hy"]],
  ["Thịnh Khắc Suy", "Thịnh Hoài", 4, ["Quế Nhĩ Phương"]],
  ["Thịnh Hoằng", "Thịnh Hoài", 4, ["Quý Loan Khanh"]],
  ["Thịnh Huyền Miên", "Thịnh Hoài", 4, []],
  ["Thịnh Giai Quân", "Thịnh Hoài", 4, []],
  ["Thịnh Hiểu Yên", "Thịnh Hoài", 4, []],
  ["Thịnh Nguyên Tâm", "Thịnh Triết", 4, []],
  ["Thịnh Uyển Anh", "Thịnh Triết", 4, []],
  ["Thịnh Tuyên", "Thịnh Triết", 4, []],
  ["Thịnh Kiều Doanh", "Thịnh Triết", 4, []],
  ["Thịnh Thiên Thành", "Thịnh Lâm Diễn", 4, ["Trương Nhiêu"]],
  ["Thịnh Điển Bình", "Thịnh Lâm Diễn", 4, []],
  ["Thịnh ABC", "Thịnh Lâm Diễn", 4, []],
  ["Thịnh Tuyết", "Thịnh Lâm Diễn", 4, []],
  ["Thịnh Huyên", "Thịnh Lâm Diễn", 4, []],
  ["Thịnh Đình Ngạn", "Thịnh Nghiêm Phàm", 4, ["Tịnh Kiều Thư"]],
  ["Thịnh Diệu Trân", "Thịnh Nghiêm Phàm", 4, []],
  ["Thịnh Viễn Thư", "Thịnh Nghiêm Phàm", 4, []],
  ["Thịnh Huyền Lệ", "Thịnh Nghiêm Phàm", 4, []],
  ["Thịnh Nguyên Bảo", "Thịnh Hoành", 5, []],
  ["Thịnh Minh Châu", "Thịnh Hoành", 5, []],
  ["Thịnh Nguyên Từ Thạch", "Thịnh Hoành", 5, ["Ngạch Siêu Tân Tinh"]],
  ["Thịnh Thiên Khải", "Thịnh Thiên Thành", 5, []],
  ["Thịnh Thanh Quân", "Thịnh Nguyên Bảo", 6, ["Sưởng Nguyên Thoa"]],
  ["Thịnh Thanh Ngạn", "Thịnh Nguyên Bảo", 6, ["Lưu Nguyệt An"]],
  ["Thịnh Vân Yên", "Thịnh Nguyên Bảo", 6, ["Châu Tác Trà"]],
  ["Thịnh Vân Khuê", "Thịnh Nguyên Bảo", 6, []],
];
const roomPartners: Record<string, string> = {
  "Thịnh Vân Kiều": "Đào Minh Cảnh",
  "Thịnh Vân Doanh": "Tiêu Chiết Uyên",
  "Thịnh Vân Niên Loan": "Ngạch Siêu Kiêu Sa",
  "Thịnh Nguyên Từ Thạch": "Ngạch Siêu Tân Tinh",
};

export function createGenealogy(data: SiteData): Genealogy {
  const first = Array.isArray(data.D?.["N"]) ? data.D["N"] as Row[] : [];
  const seasons = [first, data.N ?? []];
  const used = new Set<string>();
  const find = (name: string, season: number) => seasons[season - 1]?.find(r =>
    r["oc"] === name || (name === "Thịnh Khắc Suy" && r["oc"] === "Thịnh Khắc Duy"));
  function node(name: string, generation: number, partners: string[], defaultSeason: number): FamilyNode {
    const profiles: FamilyNode["profiles"] = [];
    for (const season of [1, 2]) {
      const row = find(name, season);
      if (row) { profiles.push({ season, row }); used.add(`${season}:${row["oc"]}`); }
    }
    const pairings = partners.map(n => ({ name: n, season: defaultSeason }));
    if (name === "Thịnh Hoành" && find("Hầu Nguyên Anh", 2)) pairings.push({ name: "Hầu Nguyên Anh", season: 2 });
    if (name === "Thịnh Nguyên Bảo" && find("Tống Nguyên Trinh", 2)) pairings.push({ name: "Tống Nguyên Trinh", season: 2 });
    for (const p of pairings) used.add(`${p.season}:${p.name}`);
    return { id: name, name, generation, seasons: profiles.map(p => p.season), partners: pairings, children: [], profiles,
      note: name === "Thịnh Nguyên Từ Thạch" ? "Nghĩa công tử · Đại phòng · Thịnh Hoành & Hầu Nguyên Anh" : name === "Thịnh Nghiêm Phàm" ? "Đàm Hân · nguyên phối; Thôi Thanh Liên · kế thê" : "" };
  }
  const nodes = new Map<string, FamilyNode>();
  for (const [name, , gen, partners] of lineage) {
    // Keep ancestors, but respect removal of profiled members in saved admin edits.
    if (gen >= 4 && !find(name, 1) && !find(name, 2)) continue;
    nodes.set(name, node(name, gen, partners, gen === 6 || name === "Thịnh Nguyên Từ Thạch" ? 2 : 1));
  }
  const root = nodes.get("Thịnh Quân");
  if (!root) throw new Error("Missing genealogy root");
  for (const [name, parent] of lineage) {
    const member = nodes.get(name);
    if (member && parent) nodes.get(parent)?.children.push(member);
  }
  const groups = new Map<string, FamilyNode[]>();
  // Every remaining named profile is visible exactly once, without invented parent edges.
  for (const [index, rows] of seasons.entries()) {
    for (const row of rows) {
      const name = row["oc"];
      if (!name || used.has(`${index + 1}:${name}`)) continue;
      const partner = roomPartners[name];
      // Partners are rendered with their matching member, even if listed later in the file.
      if (Object.values(roomPartners).includes(name) && rows.some(r => roomPartners[r["oc"] ?? ""] === name)) continue;
      const label = `Mùa ${index + 1} · ${row["chi"] || "Chưa ghi chi hệ"} · ${row["ph"] || row["vien"] || "Chưa ghi phòng"}`;
      const member = node(name, Number(row["gen"]?.match(/\d+/)?.[0] ?? 0), partner ? [partner] : [], index + 1);
      member.note = "Chưa ghi cha mẹ trong tệp Nhân gia";
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label)?.push(member);
    }
  }
  return { root, unresolved: [...groups].map(([label, members]) => ({ label, members })) };
}

// Static expansion: no pan surface, clipping, collapsed branches or hover-only information.
export function genealogyScript(model: Genealogy) {
  const json = JSON.stringify(model).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
  return `<style>
#gia-pha{--tg-tree-paper:var(--card,#fff6fa);--tg-tree-ink:var(--ink,#542b44);--tg-tree-muted:var(--muted,#91667b);--tg-tree-line:var(--line,#d6a5b9);--tg-tree-accent:var(--accent,#ab3e65);width:100%;max-width:1100px;margin:32px auto;overflow:visible;color:var(--tg-tree-ink)}
#gia-pha .tg-family{padding:0 12px 20px;overflow:visible}#gia-pha .tg-root{max-width:440px;margin:auto;text-align:center}
#gia-pha .tg-branches{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:24px;margin-top:0;position:relative}#gia-pha .tg-branches::before{content:'';position:absolute;top:0;left:0;right:0;border-top:2px solid var(--tg-tree-line)}
#gia-pha .tg-branch{min-width:0;border-top:2px solid var(--tg-tree-line);padding-top:16px}
#gia-pha .tg-branch>ul{margin:0;padding:0;list-style:none}
#gia-pha .tg-children{list-style:none;margin:0 0 0 14px;padding:8px 0 0 16px;border-left:1px solid var(--tg-tree-line)}
#gia-pha .tg-children>li{position:relative;margin:0 0 10px;min-width:0}#gia-pha .tg-children>li::before{content:'';position:absolute;left:-16px;top:24px;width:16px;border-top:1px solid var(--tg-tree-line)}
#gia-pha .tg-node{display:block;width:100%;box-sizing:border-box;min-width:0;padding:10px 12px;border:1px solid var(--tg-tree-line);border-radius:6px;background:var(--tg-tree-paper);text-align:left;white-space:normal;line-height:1.5;letter-spacing:0;color:var(--tg-tree-ink);font-family:var(--font-ui);cursor:pointer}
#gia-pha .tg-node:focus-visible{outline:2px solid var(--tg-tree-accent);outline-offset:3px}#gia-pha .tg-node b{display:block;font-size:14px;font-weight:650;overflow-wrap:anywhere}#gia-pha .tg-node span{display:block;font-size:12px;overflow-wrap:anywhere}#gia-pha .tg-node .tg-meta{font-size:10px;color:var(--tg-tree-muted);margin-bottom:2px}
#gia-pha .tg-root .tg-node{text-align:center}#gia-pha .tg-root::after{content:'';display:block;width:1px;height:24px;margin:auto;background:var(--tg-tree-line)}
#gia-pha .tg-pending{margin-top:32px;padding-top:20px;border-top:1px dashed var(--tg-tree-line)}#gia-pha .tg-pending h3{font-size:16px;margin:0 0 12px;letter-spacing:0}#gia-pha .tg-pending h4{font-size:13px;letter-spacing:0;margin:20px 0 10px}
#gia-pha .tg-pending ul{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;list-style:none;margin:0;padding:0}#gia-pha .tg-pending p{font-size:12px;color:var(--tg-tree-muted)}
#gia-pha .tg-legend{display:flex;justify-content:center;gap:14px;flex-wrap:wrap;font-size:12px;margin-bottom:20px;color:var(--tg-tree-muted)}
@media(max-width:640px){#gia-pha .tg-branches{grid-template-columns:minmax(0,1fr);gap:20px}#gia-pha .tg-family{padding:0 2px 16px}#gia-pha .tg-children{margin-left:7px;padding-left:10px}#gia-pha .tg-children>li::before{left:-10px;width:10px}#gia-pha .tg-node{padding:8px}#gia-pha .tg-pending ul{grid-template-columns:minmax(0,1fr)}}
</style><script>(function(){var model=${json},sec=document.getElementById('gia-pha'),intro=document.getElementById('gioi-thieu');if(!sec||!intro)return;
function el(tag,c,text){var e=document.createElement(tag);if(c)e.className=c;if(text)e.textContent=text;return e}
sec.replaceChildren();var heading=el('div','section-head');heading.appendChild(el('div','eyebrow','· PHẢ HỆ ·'));heading.appendChild(el('h2','','Cây gia phả Thịnh gia'));sec.appendChild(heading);
var family=el('div','tg-family');family.setAttribute('aria-label','Gia phả hai mùa, đời 1–6');sec.appendChild(family);var legend=el('div','tg-legend');legend.appendChild(el('span','','Mùa 1 · Uyên Ương Giai Ngẫu'));legend.appendChild(el('span','','Mùa 2 · Hải Thuận Tinh Huy'));family.appendChild(legend);
function show(n){var dialog=document.getElementById('detail'),text=document.getElementById('dtext'),title=document.getElementById('dname'),act=document.getElementById('dact');if(!dialog||!text||!title)return;title.textContent=n.name;text.replaceChildren();if(act)act.replaceChildren();
function field(k,v){if(!v)return;var p=el('p','');p.appendChild(el('b','',k+': '));p.appendChild(document.createTextNode(v));text.appendChild(p)}
function parentOf(root,id){for(var c of root.children){if(c.id===id)return root;var found=parentOf(c,id);if(found)return found}return null}
var parent=parentOf(model.root,n.id);field('Thế hệ',n.generation?'Đời '+n.generation:'Chưa ghi');if(parent)field(n.note.startsWith('Nghĩa công tử')?'Nghĩa phụ':'Cha',parent.name);field('Phối ngẫu',n.partners.map(function(p){return p.name+' (Mùa '+p.season+')'}).join('; '));field('Con',n.children.map(function(c){return c.name+(c.note.startsWith('Nghĩa công tử')?' (nghĩa tử)':'')}).join('; '));field('Ghi chú',n.note);
function profile(r,season){[['Vị trí','pos'],['Người đảm nhận','who'],['Tuổi','age'],['Chi hệ','chi'],['Phòng','ph'],['Viện','vien'],['Chức vụ','info'],['Nơi ngụ','home'],['Kịch bản','story']].forEach(function(f){field(f[0],r[f[1]])});var t=window.TG&&window.TG['m'+season];if(t&&t.A)field('Thành tích',t.A[r.oc])}
n.profiles.forEach(function(p){text.appendChild(el('h4','','Mùa '+p.season));profile(p.row,p.season)});n.partners.forEach(function(p){var t=window.TG&&window.TG['m'+p.season],r=t&&t.N.find(function(r){return r.oc===p.name});if(r){text.appendChild(el('h4','','Phối ngẫu · '+p.name+' · Mùa '+p.season));profile(r,p.season)}});dialog.classList.add('show');dialog.scrollTop=0;var close=document.getElementById('dx');if(close)close.focus()}
function render(n){var li=el('li','');li.dataset.member=n.id;var b=el('button','tg-node');b.type='button';b.setAttribute('aria-label','Hồ sơ '+n.name);b.appendChild(el('span','tg-meta',(n.generation?'Đời '+n.generation:'Chưa ghi đời')+(n.seasons.length?' · Mùa '+n.seasons.join(' & '):' · Tổ tiên')));b.appendChild(el('b','',n.name));n.partners.forEach(function(p){b.appendChild(el('span','','Phối ngẫu: '+p.name+(n.partners.length>1?' · Mùa '+p.season:'')))});if(n.note&&!n.note.startsWith('Chưa ghi'))b.appendChild(el('span','tg-meta',n.note));b.onclick=function(){show(n)};li.appendChild(b);if(n.children.length){var ul=el('ul','tg-children');n.children.forEach(function(c){ul.appendChild(render(c))});li.appendChild(ul)}return li}
var root=el('div','tg-root'),r=render(Object.assign({},model.root,{children:[]}));root.appendChild(r.firstChild);family.appendChild(root);var branches=el('div','tg-branches');family.appendChild(branches);model.root.children.forEach(function(n){var branch=el('div','tg-branch'),u=el('ul','');u.appendChild(render(n));branch.appendChild(u);branches.appendChild(branch)});
if(model.unresolved.length){var pending=el('div','tg-pending');pending.appendChild(el('h3','','Các phòng chưa ghi đủ quan hệ cha mẹ'));pending.appendChild(el('p','','Tên và phòng giữ theo tệp Nhân gia; quan hệ cha mẹ chưa được xác định.'));model.unresolved.forEach(function(g){pending.appendChild(el('h4','',g.label));var u=el('ul','');g.members.forEach(function(n){u.appendChild(render(n))});pending.appendChild(u)});family.appendChild(pending)}
var home=sec.parentNode;function place(){var hash=location.hash.slice(1);if(!hash||hash==='gioi-thieu'){var history=intro.querySelector('.history');if(history)history.insertAdjacentElement('afterend',sec);sec.classList.remove('pg-off')}else{if(sec.parentNode===intro)home.insertBefore(sec,intro.nextSibling);sec.classList.toggle('pg-off',hash!=='gia-pha')}}addEventListener('hashchange',place);place();
var hub=intro.querySelector('a[href="#gia-pha"] span');if(hub)hub.textContent='Cây chung hai mùa · Đời 1–6';
})();</script>`;
}