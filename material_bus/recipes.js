const MACHINE_ICONS = {
  Smelter: "🔥", ChemicalPlant: "🧪", OilRefinery: "🛢️",
  AssemblingMachine: "⚙️", MiniatureParticleCollider: "💥",
  Fractionator: "⚗️", MatrixLab: "🧬"
};

let RECIPES = [];
let ITEM_TYPES = {};
let sortField = "id";
let sortDir = 1;

function itemBadge(name) {
  const type = ITEM_TYPES[name] || "?";
  return `<span class="badge badge-${type}">${name}</span>`;
}

function build(data) {
  // Build ITEM_TYPES lookup
  data.items.forEach(i => { ITEM_TYPES[i.name] = i.type; });

  // Build tech unlock lookup: tech_id => tech name
  const techNames = {};
  data.techs.forEach(t => {
    const name = t.name_cn.replace(/^T/, "");
    t.unlock_ids.forEach(rid => { techNames[rid] = name; });
  });

  // Build RECIPES array
  RECIPES = data.recipes.map(r => ({
    id: r.id,
    n: r.name,
    m: r.made_in,
    t: r.time,
    i: r.ingredients.map(x => [x.item, x.count]),
    r: r.results.map(x => [x.item, x.count]),
    u: techNames[r.id] || "",
    c: r.tier_color || "None"
  }));

  render();
}

function render() {
  const q = document.getElementById("search").value.toLowerCase();
  const machine = document.getElementById("machine-filter").value;
  const rows = RECIPES.filter(r => {
    if (q && !r.n.toLowerCase().includes(q) &&
        !r.i.some(x => x[0].toLowerCase().includes(q)) &&
        !r.r.some(x => x[0].toLowerCase().includes(q)))
      return false;
    if (machine && r.m !== machine) return false;
    return true;
  });

    const TIER_ORDER = ["None", "Blue", "Red", "Yellow", "Purple", "Green", "White"];
    rows.sort((a, b) => {
    let va, vb;
    if (sortField === "id") { va = a.id; vb = b.id; }
    else if (sortField === "name") { va = a.n; vb = b.n; }
    else if (sortField === "machine") { va = a.m; vb = b.m; }
    else if (sortField === "time") { va = a.t; vb = b.t; }
    else if (sortField === "tier") { va = TIER_ORDER.indexOf(a.c); vb = TIER_ORDER.indexOf(b.c); }
    return (va < vb ? -1 : va > vb ? 1 : 0) * sortDir;
  });

  const tbody = document.getElementById("table-body");
  tbody.innerHTML = "";
  rows.forEach(r => {
    const tr = document.createElement("tr");
    const rate = (n, t) => (n / t).toFixed(2).replace(/\.?0+$/, "");
    const ings = r.i.map(x => `${x[1]}x ${itemBadge(x[0])} <span class="rate">(${rate(x[1], r.t)}/s)</span>`).join("<br>");
    const ress = r.r.map(x => `${x[1]}x ${itemBadge(x[0])} <span class="rate">(${rate(x[1], r.t)}/s)</span>`).join("<br>");
    const icon = MACHINE_ICONS[r.m] || "🏭";
    tr.innerHTML = `
      <td class="num">${r.id}</td>
      <td>${r.n}</td>
      <td>${icon} ${r.m}</td>
      <td class="num">${r.t}</td>
      <td>${ings}</td>
      <td>${ress}</td>
      <td>${r.u || ""}</td>
      <td><span class="badge badge-${r.c}">${r.c}</span></td>`;
    tbody.appendChild(tr);
  });
  document.getElementById("count").textContent = `${rows.length} / ${RECIPES.length} recipes`;
}

function sortBy(field) {
  if (sortField === field) sortDir *= -1;
  else { sortField = field; sortDir = 1; }
  document.querySelectorAll("th").forEach(th => th.classList.remove("asc", "desc"));
  const idx = {id:0,name:1,machine:2,time:3,tier:7}[field];
  const th = document.querySelectorAll("th")[idx];
  if (th) th.classList.add(sortDir === 1 ? "asc" : "desc");
  render();
}

fetch("dsp_latest_flat.json").then(r => r.json()).then(build);
