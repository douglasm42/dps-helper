const MACHINE_INFO = {
  Smelter:                    { icon: "smelter",          name: "Arc Smelter" },
  ChemicalPlant:              { icon: "chemical-plant",   name: "Chemical Plant" },
  OilRefinery:                { icon: "oil-refinery",     name: "Oil Refinery" },
  AssemblingMachine:          { icon: "assembler-1",      name: "Assembling Machine Mk.I" },
  MiniatureParticleCollider:  { icon: "hadron-collider",  name: "Miniature Particle Collider" },
  Fractionator:               { icon: "fractionator",     name: "Fractionator" },
  MatrixLab:                  { icon: "lab",              name: "Matrix Lab" }
};

let RECIPES = [];
let ITEM_TYPES = {};
let ITEM_ICONS = {};
let TECH_ICONS = {};
let sortField = "id";
let sortDir = 1;

function itemBadge(name) {
  if (ITEM_ICONS[name]) {
    return `<img class="item-icon" src="icons/${ITEM_ICONS[name]}.png" title="${name}" alt="${name}">`;
  }
  return name;
}

function build(data) {
  data.items.forEach(i => { ITEM_TYPES[i.name] = i.type; ITEM_ICONS[i.name] = i.icon; });

  const techMap = {};
  TECH_ICONS = {};
  data.techs.forEach(t => {
    TECH_ICONS[t.name] = t.icon;
    t.unlock_ids.forEach(rid => { techMap[rid] = t.name; });
  });

  RECIPES = data.recipes.map(r => ({
    id: r.id, n: r.name, m: r.made_in, t: r.time,
    i: r.ingredients.map(x => [x.item, x.count]),
    r: r.results.map(x => [x.item, x.count]),
    u: techMap[r.id] || "", c: r.tier_color || "None"
  }));

  buildMachineSelectors("machine-speed-selectors");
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

  rows.sort((a, b) => {
    let va, vb;
    if (sortField === "name") { va = a.n; vb = b.n; }
    else if (sortField === "machine") { va = a.m; vb = b.m; }
    else if (sortField === "time") { va = a.t; vb = b.t; }
    else if (sortField === "tier") { va = TIER_ORDER.indexOf(a.c); vb = TIER_ORDER.indexOf(b.c); }
    return (va < vb ? -1 : va > vb ? 1 : 0) * sortDir;
  });

  const tbody = document.getElementById("table-body");
  tbody.innerHTML = "";
  rows.forEach(r => {
    const tr = document.createElement("tr");
    const speed = machineSpeeds[r.m] || 1;
    const rate = (n, t) => formatRateDisplay((n / t) * speed);
    const ings = r.i.map(x => `${x[1]}x ${itemBadge(x[0])} <span class="rate">${rate(x[1], r.t)}</span>`).join("<br>");
    const ress = r.r.map(x => `${x[1]}x ${itemBadge(x[0])} <span class="rate">${rate(x[1], r.t)}</span>`).join("<br>");
    const selOpt = getMachineOption(r.m);
    const mi = selOpt || MACHINE_INFO[r.m];
    const recipeIcon = ITEM_ICONS[r.n] || (r.r.length > 0 ? ITEM_ICONS[r.r[0][0]] : null);
    const recipeImg = recipeIcon ? `<img class="item-icon" src="icons/${recipeIcon}.png" title="${r.n}" alt="${r.n}">` : "";
    const techIcon = r.u && TECH_ICONS[r.u] ? `<img class="item-icon" src="icons/${TECH_ICONS[r.u]}.png" title="${r.u}" alt="${r.u}">` : "";
    const techContent = techIcon || r.u || "";
    tr.innerHTML = `
      <td>${recipeImg}</td>
      <td>${mi ? `<img class="item-icon" src="icons/${mi.icon}.png" title="${mi.name}" alt="${mi.name}"> ${selOpt ? selOpt.speed + "x" : ""}` : r.m}</td>
      <td class="num">${parseFloat(r.t.toFixed(4))}s</td>
      <td>${ings}</td>
      <td>${ress}</td>
      <td>${techContent}</td>
      <td>${r.c !== "None" ? `<img class="item-icon" src="icons/${TIER_ICONS[r.c]}.png" title="${r.c}" alt="${r.c}">` : ""}</td>`;
    tbody.appendChild(tr);
  });
  document.getElementById("count").textContent = `${rows.length} / ${RECIPES.length} recipes`;
}

function sortBy(field) {
  if (sortField === field) sortDir *= -1;
  else { sortField = field; sortDir = 1; }
  document.querySelectorAll("th").forEach(th => th.classList.remove("asc", "desc"));
  const idx = {name:0,machine:1,time:2,tier:6}[field];
  const th = document.querySelectorAll("th")[idx];
  if (th) th.classList.add(sortDir === 1 ? "asc" : "desc");
  render();
}

onDataChange(render);
fetch("dsp_latest_flat.json").then(r => r.json()).then(build);
