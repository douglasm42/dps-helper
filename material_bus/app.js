const TYPE_ORDER = ["Production", "Logistics", "Turret", "Defense"];

let BUILDING_DATA = {};
let ITEM_TYPES = {};
let sortField = "count";

function build(data) {
  ITEM_TYPES = {};
  data.items.forEach(i => { ITEM_TYPES[i.name] = i.type; });

  // Build recipe lookup and BUILDING_DATA
  const recipeForItem = {};
  data.recipes.forEach(r => {
    r.results.forEach(res => { recipeForItem[res.item] ||= r; });
  });

  const buildingTypes = new Set(TYPE_ORDER);
  const buildings = data.items.filter(i =>
    buildingTypes.has(i.type) && recipeForItem[i.name] && i.name !== "FullAccumulator"
  );
  const seen = new Set();
  buildings.forEach(b => {
    if (seen.has(b.name)) return;
    seen.add(b.name);
    const rec = recipeForItem[b.name];
    BUILDING_DATA[b.name] = {
      type: b.type,
      time: rec.time,
      ingredients: rec.ingredients.map(x => ({ item: x.item, count: x.count })),
      tier: rec.tier_color
    };
  });

  renderSidebar();
  update();
}

function renderSidebar() {
  const list = document.getElementById("building-list");
  list.innerHTML = "";
  const tiers = ["Blue", "Red", "Yellow", "Purple", "Green", "White", "None"];
  tiers.forEach(tier => {
    const names = Object.keys(BUILDING_DATA).filter(n => BUILDING_DATA[n].tier === tier);
    if (names.length === 0) return;
    const div = document.createElement("div");
    div.className = "type-group";
    const h3 = document.createElement("h3");
    h3.textContent = tier;
    h3.onclick = () => {
      const cbs = div.querySelectorAll("input");
      const allChecked = [...cbs].every(c => c.checked);
      cbs.forEach(c => c.checked = !allChecked);
      update();
    };
    div.appendChild(h3);
    names.sort().forEach(name => {
      const bd = BUILDING_DATA[name];
      const label = document.createElement("label");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = true;
      cb.dataset.name = name;
      cb.onchange = update;
      label.appendChild(cb);
      const type = document.createElement("span");
      type.className = "type-icon type-" + bd.type;
      label.appendChild(type);
      label.appendChild(document.createTextNode(name));
      div.appendChild(label);
    });
    list.appendChild(div);
  });
}

function selectAll() {
  document.querySelectorAll("#building-list input").forEach(c => c.checked = true);
  update();
}
function deselectAll() {
  document.querySelectorAll("#building-list input").forEach(c => c.checked = false);
  update();
}

function sortBy(field) {
  sortField = field;
  update();
}

function update() {
  const selected = [...document.querySelectorAll("#building-list input:checked")].map(c => c.dataset.name);
  document.getElementById("summary-bar").textContent = `${selected.length} building(s) selected.`;

  const mats = {};
  selected.forEach(name => {
    const b = BUILDING_DATA[name];
    b.ingredients.forEach(ing => {
      if (!mats[ing.item]) mats[ing.item] = { buildings: new Set(), rate: 0 };
      mats[ing.item].buildings.add(name);
      mats[ing.item].rate += ing.count / b.time;
    });
  });

  let entries = Object.entries(mats);
  if (sortField === "name") entries.sort((a, b) => a[0].localeCompare(b[0]));
  else if (sortField === "type") entries.sort((a, b) => (ITEM_TYPES[a[0]]||"").localeCompare(ITEM_TYPES[b[0]]||""));
  else if (sortField === "count") entries.sort((a, b) => b[1].buildings.size - a[1].buildings.size || b[1].rate - a[1].rate);
  else if (sortField === "rate") entries.sort((a, b) => b[1].rate - a[1].rate);

  const tbody = document.getElementById("table-body");
  tbody.innerHTML = "";
  if (entries.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="empty">Select buildings to see material rates.</td></tr>';
    return;
  }
  entries.forEach(([name, info]) => {
    const tr = document.createElement("tr");
    const type = ITEM_TYPES[name] || "?";
    tr.innerHTML = `
      <td><span class="type-icon type-${type}"></span>${name}</td>
      <td><span class="badge badge-${type}">${type}</span></td>
      <td class="num">${info.buildings.size}</td>
      <td class="num">${info.rate.toFixed(3)}</td>`;
    tbody.appendChild(tr);
  });
}

fetch("dsp_latest_flat.json").then(r => r.json()).then(build);
