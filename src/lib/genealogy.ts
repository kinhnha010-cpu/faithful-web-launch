import type { Row, SiteData } from "./site-content";
import { familyEntriesSchema, type FamilyEntry } from "./genealogy-schema";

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
  if (data.genealogy) {
    const entries = familyEntriesSchema.parse(data.genealogy);
    const nodes = new Map(entries.map(e => [e.id, {
      id: e.id, name: e.name, generation: e.generation, seasons: e.seasons, partners: e.partners,
      note: e.relationship === "adopted" && !e.note.startsWith("Nghĩa công tử") ? "Nghĩa công tử · " + e.note : e.note,
      children: [] as FamilyNode[], profiles: seasons.flatMap((rows, i) => {
        const row = rows.find(r => r["oc"] === e.profileName);
        return row ? [{ season: i + 1, row }] : [];
      }),
    } satisfies FamilyNode]));
    const groups = new Map<string, FamilyNode[]>();
    let root: FamilyNode | undefined;
    for (const e of [...entries].sort((a, b) => a.order - b.order)) {
      const n = nodes.get(e.id);
      if (!n) continue;
      if (e.parentId) nodes.get(e.parentId)?.children.push(n);
      else if (!e.group) root = n;
      else { if (!groups.has(e.group)) groups.set(e.group, []); groups.get(e.group)?.push(n); }
    }
    if (!root) throw new Error("Missing genealogy root");
    return { root, unresolved: [...groups].map(([label, members]) => ({ label, members })) };
  }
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

export function genealogyEntries(data: SiteData): FamilyEntry[] {
  if (data.genealogy) return familyEntriesSchema.parse(data.genealogy);
  const model = createGenealogy(data), entries: FamilyEntry[] = [];
  function walk(n: FamilyNode, parentId: string | null, group: string, order: number) {
    entries.push({ id: n.id, name: n.name, profileName: n.profiles[0]?.row["oc"] ?? n.name,
      parentId, group, order, generation: n.generation || 1, partners: n.partners, seasons: n.seasons,
      note: n.note, relationship: n.note.startsWith("Nghĩa công tử") ? "adopted" : parentId ? "biological" : "unknown" });
    n.children.forEach((c, i) => walk(c, n.id, "", i));
  }
  walk(model.root, null, "", 0);
  model.unresolved.forEach(g => g.members.forEach((n, i) => walk(n, null, g.label, i)));
  return entries;
}

// Static expansion: no pan surface, clipping, collapsed branches or hover-only information.
export function genealogyScript(model: Genealogy) {
  const json = JSON.stringify(model).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
  return `<style>
#gia-pha{--tg-tree-paper:var(--cream);--tg-tree-ink:var(--ink);--tg-tree-muted:var(--muted);--tg-tree-line:var(--gold);--tg-tree-accent:var(--navy);width:100%;max-width:1400px;margin:28px auto;overflow:visible;color:var(--tg-tree-ink)}
#gia-pha .tg-family{padding:20px 14px;overflow:visible;background:var(--cream);border-radius:8px}
#gia-pha .tg-canvas{position:relative;width:100%;min-height:200px;margin-top:14px}
#gia-pha .tg-links{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}
#gia-pha .tg-link{fill:none;stroke:var(--tg-tree-line);stroke-width:1.5}
#gia-pha .tg-link.adopted{stroke-dasharray:5 4}
#gia-pha .tg-node{position:absolute;box-sizing:border-box;min-width:0;padding:8px 5px;border:1px solid var(--tg-tree-accent);border-radius:3px;background:var(--tg-tree-paper);text-align:center;white-space:normal;line-height:1.45;letter-spacing:0;color:var(--tg-tree-ink);font-family:var(--font-ui);cursor:pointer}
#gia-pha .tg-node:focus-visible{outline:2px solid var(--tg-tree-line);outline-offset:3px}#gia-pha .tg-node b{display:block;font-size:12px;font-weight:650;overflow-wrap:anywhere}#gia-pha .tg-node span{display:block;font-size:10px;overflow-wrap:anywhere}#gia-pha .tg-node .tg-meta{font-size:9px;color:var(--tg-tree-muted);margin:2px 0}#gia-pha .tg-node .tg-position{color:var(--red);font-size:10px}
#gia-pha .tg-headings{display:grid;gap:10px;text-align:center;font:10px var(--font-ui);color:var(--tg-tree-accent);letter-spacing:0}#gia-pha .tg-headings span{padding-bottom:5px;border-bottom:2px solid var(--tg-tree-line)}
#gia-pha .tg-pending{margin-top:24px;padding-top:16px;border-top:1px dashed var(--tg-tree-line)}#gia-pha .tg-pending h3{font-size:16px;margin:0 0 12px;letter-spacing:0}#gia-pha .tg-pending h4{font-size:13px;letter-spacing:0;margin:20px 0 10px}
#gia-pha .tg-pending ul{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;list-style:none;margin:0;padding:0}#gia-pha .tg-pending .tg-node{position:static;width:100%!important}#gia-pha .tg-pending p{font-size:12px;color:var(--tg-tree-muted)}
#gia-pha .tg-legend{display:flex;justify-content:center;gap:14px;flex-wrap:wrap;font-size:12px;margin-bottom:16px;color:var(--tg-tree-muted)}
#gia-pha .tg-toolbar{display:flex;justify-content:space-between;gap:8px;align-items:center;margin-bottom:12px;font-size:12px}#gia-pha .tg-expand{padding:6px 12px;border:1px solid var(--tg-tree-accent);border-radius:4px;color:var(--tg-tree-accent);background:var(--cream);font-family:var(--font-ui)}
#gia-pha.tg-full{position:fixed;inset:0;z-index:999999;max-width:none;width:100%;height:100%;margin:0;overflow:auto;background:var(--cream);padding:16px;box-sizing:border-box}
#detail.show{z-index:1000001!important}#dback{z-index:1000000!important}
@media(max-width:640px){#gia-pha .tg-family{padding:14px 6px}#gia-pha .tg-node{padding:6px 2px}#gia-pha .tg-node b{font-size:10px}#gia-pha .tg-node span{font-size:9px}#gia-pha .tg-headings{gap:4px;font-size:9px}#gia-pha .tg-pending ul{grid-template-columns:repeat(2,minmax(0,1fr))}}
</style><script>(function(){var model=${json},sec=document.getElementById('gia-pha'),intro=document.getElementById('gioi-thieu');if(!sec||!intro)return;
function el(tag,c,text){var e=document.createElement(tag);if(c)e.className=c;if(text)e.textContent=text;return e}
sec.replaceChildren();var heading=el('div','section-head');heading.appendChild(el('div','eyebrow','· PHẢ HỆ ·'));heading.appendChild(el('h2','','Cây gia phả Thịnh gia'));sec.appendChild(heading);
var family=el('div','paper history tg-family');family.setAttribute('aria-label','Gia phả hai mùa, đời 1–6');sec.appendChild(family);var legend=el('div','tg-legend');legend.appendChild(el('span','','Mùa 1 · Uyên Ương Giai Ngẫu'));legend.appendChild(el('span','','Mùa 2 · Hải Thuận Tinh Huy'));family.appendChild(legend);
function show(n){var dialog=document.getElementById('detail'),text=document.getElementById('dtext'),title=document.getElementById('dname'),act=document.getElementById('dact');if(!dialog||!text||!title)return;title.textContent=n.name;text.replaceChildren();if(act)act.replaceChildren();
function field(k,v){if(!v)return;var p=el('p','');p.appendChild(el('b','',k+': '));p.appendChild(document.createTextNode(v));text.appendChild(p)}
function parentOf(root,id){for(var c of root.children){if(c.id===id)return root;var found=parentOf(c,id);if(found)return found}return null}
var parent=parentOf(model.root,n.id);field('Thế hệ',n.generation?'Đời '+n.generation:'Chưa ghi');if(parent)field(n.note.startsWith('Nghĩa công tử')?'Nghĩa phụ':'Cha',parent.name);field('Phối ngẫu',n.partners.map(function(p){return p.name+' (Mùa '+p.season+')'}).join('; '));field('Con',n.children.map(function(c){return c.name+(c.note.startsWith('Nghĩa công tử')?' (nghĩa tử)':'')}).join('; '));field('Ghi chú',n.note);
function profile(r,season){[['Vị trí','pos'],['Người đảm nhận','who'],['Tuổi','age'],['Chi hệ','chi'],['Phòng','ph'],['Viện','vien'],['Chức vụ','info'],['Nơi ngụ','home'],['Kịch bản','story']].forEach(function(f){field(f[0],r[f[1]])});var t=window.TG&&window.TG['m'+season];if(t&&t.A)field('Thành tích',t.A[r.oc])}
n.profiles.forEach(function(p){text.appendChild(el('h4','','Mùa '+p.season));profile(p.row,p.season)});n.partners.forEach(function(p){var t=window.TG&&window.TG['m'+p.season],r=t&&t.N.find(function(r){return r.oc===p.name});if(r){text.appendChild(el('h4','','Phối ngẫu · '+p.name+' · Mùa '+p.season));profile(r,p.season)}});dialog.classList.add('show');dialog.scrollTop=0;var close=document.getElementById('dx');if(close)close.focus()}
function button(n){var b=el('button','tg-node');b.type='button';b.dataset.member=n.id;b.setAttribute('aria-label','Hồ sơ '+n.name);b.appendChild(el('b','',n.name));var latest=n.profiles[n.profiles.length-1];if(latest){b.appendChild(el('span','tg-position',latest.row.pos));if(latest.row.info&&latest.row.info!=='Không')b.appendChild(el('span','',latest.row.info))}n.partners.forEach(function(p){b.appendChild(el('span','',p.name+(n.partners.length>1?' · Mùa '+p.season:'')))});b.appendChild(el('span','tg-meta','Đời '+n.generation+(n.seasons.length?' · Mùa '+n.seasons.join(' & '):'')));if(n.note&&!n.note.startsWith('Chưa ghi'))b.appendChild(el('span','tg-meta',n.note));b.onclick=function(){show(n)};return b}
function render(n){var li=el('li','');li.appendChild(button(n));if(n.children.length){var u=el('ul','');n.children.forEach(function(c){u.appendChild(render(c))});li.appendChild(u)}return li}
var toolbar=el('div','tg-toolbar'),expand=el('button','tg-expand','⛶');expand.type='button';expand.title='Toàn màn hình';expand.setAttribute('aria-label','Toàn màn hình gia phả');expand.setAttribute('aria-pressed','false');toolbar.appendChild(el('span','','Hai mùa · Tất cả nhánh'));toolbar.appendChild(expand);family.appendChild(toolbar);
var canvas=el('div','tg-canvas'),headings=el('div','tg-headings'),ns=[],depths=new Map();function collect(n,d){ns.push(n);depths.set(n.id,d);n.children.forEach(function(c){collect(c,d+1)})}collect(model.root,0);var columns=Math.max.apply(null,Array.from(depths.values()))+1;headings.style.gridTemplateColumns='repeat('+columns+',minmax(0,1fr))';for(var g=0;g<columns;g++)headings.appendChild(el('span','','ĐỜI '+(g+1)));family.appendChild(headings);family.appendChild(canvas);
var svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.classList.add('tg-links');svg.setAttribute('aria-hidden','true');canvas.appendChild(svg);var buttons=new Map();ns.forEach(function(n){var b=button(n);buttons.set(n.id,b);canvas.appendChild(b)});
function layout(){var w=canvas.clientWidth,gap=w<640?5:14,col=w/columns,bw=Math.max(24,col-gap),heights=new Map(),sizes=new Map(),points=new Map();buttons.forEach(function(b){b.style.width=bw+'px'});ns.forEach(function(n){var b=buttons.get(n.id);heights.set(n.id,b.offsetHeight)});
function measure(n){var h=heights.get(n.id),kids=n.children.reduce(function(sum,c){return sum+measure(c)+18},0);var size=Math.max(h+18,kids);sizes.set(n.id,size);return size}var total=measure(model.root);
function pos(n,top){var size=sizes.get(n.id),h=heights.get(n.id),x=depths.get(n.id)*col+gap/2,y=top+size/2-h/2;points.set(n.id,{x:x,y:y,h:h});var b=buttons.get(n.id);b.style.left=x+'px';b.style.top=y+'px';var childHeight=n.children.reduce(function(sum,c){return sum+sizes.get(c.id)+18},0);var t=top+(size-childHeight)/2;n.children.forEach(function(c){pos(c,t);t+=sizes.get(c.id)+18})}pos(model.root,0);canvas.style.height=total+'px';svg.setAttribute('viewBox','0 0 '+w+' '+total);svg.replaceChildren();ns.forEach(function(n){var a=points.get(n.id);n.children.forEach(function(c){var b=points.get(c.id),path=document.createElementNS('http://www.w3.org/2000/svg','path'),x=a.x+bw,y=a.y+a.h/2,end=b.x,ey=b.y+b.h/2,mid=(x+end)/2;path.setAttribute('d','M '+x+' '+y+' H '+mid+' V '+ey+' H '+end);path.setAttribute('class','tg-link'+(c.note.startsWith('Nghĩa công tử')?' adopted':''));svg.appendChild(path)})})}
expand.onclick=function(){sec.classList.toggle('tg-full');expand.setAttribute('aria-pressed',String(sec.classList.contains('tg-full')));expand.title=sec.classList.contains('tg-full')?'Thoát toàn màn hình':'Toàn màn hình';requestAnimationFrame(layout)};addEventListener('keydown',function(e){if(e.key==='Escape'&&sec.classList.contains('tg-full')){sec.classList.remove('tg-full');expand.setAttribute('aria-pressed','false');requestAnimationFrame(layout)}});var observer=new ResizeObserver(function(){if(canvas.clientWidth)layout()});observer.observe(canvas);if(document.fonts)document.fonts.ready.then(layout);
if(model.unresolved.length){var pending=el('div','tg-pending');pending.appendChild(el('h3','','Các phòng chưa ghi đủ quan hệ cha mẹ'));pending.appendChild(el('p','','Tên và phòng giữ theo tệp Nhân gia; quan hệ cha mẹ chưa được xác định.'));model.unresolved.forEach(function(g){pending.appendChild(el('h4','',g.label));var u=el('ul','');g.members.forEach(function(n){u.appendChild(render(n))});pending.appendChild(u)});family.appendChild(pending)}
var home=sec.parentNode;function place(){var hash=location.hash.slice(1);if(!hash||hash==='gioi-thieu'){var history=intro.querySelector('.history');if(history)history.insertAdjacentElement('afterend',sec);sec.classList.remove('pg-off')}else{if(sec.parentNode===intro)home.insertBefore(sec,intro.nextSibling);sec.classList.toggle('pg-off',hash!=='gia-pha')}}addEventListener('hashchange',function(){place();requestAnimationFrame(layout)});place();requestAnimationFrame(layout);
var hub=intro.querySelector('a[href="#gia-pha"] span');if(hub)hub.textContent='Cây chung hai mùa · Đời 1–6';
})();</script>`;
}