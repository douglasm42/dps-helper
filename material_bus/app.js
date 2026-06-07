let BUILDING_DATA = {};
let ITEM_TYPES = {};
let ITEM_ICONS = {};
let MATERIAL_TIER = {};
let sortField = "count";

function build(data) {
  ITEM_TYPES = {};
  ITEM_ICONS = {};
  data.items.forEach(i => { ITEM_TYPES[i.name] = i.type; ITEM_ICONS[i.name] = i.icon; });

  MATERIAL_TIER = {};
  data.recipes.forEach(r => {
    const tier = r.tier_color || "None";
    r.results.forEach(res => {
      if (!MATERIAL_TIER[res.item]) MATERIAL_TIER[res.item] = tier;
    });
  });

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
      made_in: rec.made_in,
      tier: rec.tier_color
    };
  });

  buildMachineSelectors("machine-speed-selectors");
  renderSidebar();
  update();
}

function renderSidebar() {
  const list = document.getElementById("building-list");
  list.innerHTML = "";
  TIER_ORDER.forEach(tier => {
    const tierNames = Object.keys(BUILDING_DATA).filter(n => BUILDING_DATA[n].tier === tier);
    if (tierNames.length === 0) return;
    const tierDiv = document.createElement("div");
    tierDiv.className = "tier-group";
    const h3 = document.createElement("h3");
    if (tier !== "None" && TIER_ICONS[tier]) {
      const img = document.createElement("img");
      img.className = "item-icon-small";
      img.src = `icons/${TIER_ICONS[tier]}.png`;
      img.title = tier;
      img.alt = tier;
      img.style.marginRight = "4px";
      h3.appendChild(img);
    }
    h3.appendChild(document.createTextNode(tier !== "None" ? tier + " Tier" : tier));
    h3.onclick = () => {
      const items = tierDiv.querySelectorAll(".building-item");
      const allDisabled = [...items].every(item => item.classList.contains("disabled"));
      items.forEach(item => item.classList.toggle("disabled", !allDisabled));
      update();
    };
    tierDiv.appendChild(h3);
    TYPE_ORDER.forEach(type => {
      const names = tierNames.filter(n => BUILDING_DATA[n].type === type).sort();
      if (names.length === 0) return;
      const typeDiv = document.createElement("div");
      typeDiv.className = "type-group";
      const h4 = document.createElement("h4");
      h4.textContent = type;
      h4.onclick = (e) => {
        e.stopPropagation();
        const items = typeDiv.querySelectorAll(".building-item");
        const allDisabled = [...items].every(item => item.classList.contains("disabled"));
        items.forEach(item => item.classList.toggle("disabled", !allDisabled));
        update();
      };
      typeDiv.appendChild(h4);
      names.forEach(name => {
        const item = document.createElement("div");
        item.className = "building-item";
        item.dataset.name = name;
        const icon = document.createElement("img");
        icon.className = "item-icon-small";
        icon.src = ITEM_ICONS[name] ? `icons/${ITEM_ICONS[name]}.png` : "";
        icon.alt = "";
        item.appendChild(icon);
        const span = document.createElement("span");
        span.textContent = name;
        item.appendChild(span);
        item.addEventListener("click", (e) => {
          e.stopPropagation();
          item.classList.toggle("disabled");
          update();
        });
        typeDiv.appendChild(item);
      });
      tierDiv.appendChild(typeDiv);
    });
    list.appendChild(tierDiv);
  });
}

function selectAll() {
  document.querySelectorAll("#building-list .building-item").forEach(item => item.classList.remove("disabled"));
  update();
}
function deselectAll() {
  document.querySelectorAll("#building-list .building-item").forEach(item => item.classList.add("disabled"));
  update();
}

function sortBy(field) {
  sortField = field;
  update();
}

function update() {
  const selected = [...document.querySelectorAll("#building-list .building-item:not(.disabled)")].map(item => item.dataset.name);
  document.getElementById("summary-bar").textContent = `${selected.length} building(s) selected.`;

  const mats = {};
  selected.forEach(name => {
    const b = BUILDING_DATA[name];
    const speed = machineSpeeds[b.made_in] || 1;
    b.ingredients.forEach(ing => {
      if (!mats[ing.item]) mats[ing.item] = { buildings: new Set(), rate: 0 };
      mats[ing.item].buildings.add(name);
      mats[ing.item].rate += (ing.count / b.time) * speed;
    });
  });

  let entries = Object.entries(mats);
  if (sortField === "name") entries.sort((a, b) => a[0].localeCompare(b[0]));
  else if (sortField === "tier") entries.sort((a, b) => TIER_ORDER.indexOf(MATERIAL_TIER[a[0]]||"None") - TIER_ORDER.indexOf(MATERIAL_TIER[b[0]]||"None"));
  else if (sortField === "count") entries.sort((a, b) => b[1].buildings.size - a[1].buildings.size || b[1].rate - a[1].rate);
  else if (sortField === "value") {
    if (displayMode === "belt_pct") entries.sort((a, b) => b[1].rate / beltSpeed * 100 - a[1].rate / beltSpeed * 100);
    else if (displayMode === "belt_frac") entries.sort((a, b) => b[1].rate / beltSpeed - a[1].rate / beltSpeed);
    else if (displayMode === "abs_belts") entries.sort((a, b) => Math.ceil(b[1].rate / beltSpeed) - Math.ceil(a[1].rate / beltSpeed));
    else entries.sort((a, b) => b[1].rate - a[1].rate);
  }

  let valueHeader;
  if (displayMode === "sec") valueHeader = "Rate (items/s)";
  else if (displayMode === "min") valueHeader = "Rate (items/min)";
  else if (displayMode === "belt_pct") valueHeader = "Belt %";
  else if (displayMode === "abs_belts") valueHeader = "Belts";
  else valueHeader = "Belts";

  document.getElementById("value-header").textContent = valueHeader;

  renderRecipeUsage();

  const tbody = document.getElementById("table-body");
  tbody.innerHTML = "";
  if (entries.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty">Select buildings to see material rates.</td></tr>';
    return;
  }

  entries.forEach(([name, info], idx) => {
    const tr = document.createElement("tr");
    const tier = MATERIAL_TIER[name] || "None";
    const iconSrc = ITEM_ICONS[name] ? `icons/${ITEM_ICONS[name]}.png` : "";

    const valueStr = formatRateDisplay(info.rate);

    tr.innerHTML = `
      <td class="num">${idx + 1}</td>
      <td><img class="item-icon" src="${iconSrc}" title="${name}" alt="${name}"></td>
      <td>${tier !== "None" ? `<img class="item-icon" src="icons/${TIER_ICONS[tier]}.png" title="${tier}" alt="${tier}">` : ""}</td>
      <td class="num">${info.buildings.size}</td>
      <td class="num">${valueStr}</td>`;
    tbody.appendChild(tr);
  });
}

// Tab switching
document.querySelector(".tab-bar").addEventListener("click", e => {
  const tab = e.target.closest(".tab");
  if (!tab) return;
  document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
  tab.classList.add("active");
  document.getElementById("tab-" + tab.dataset.tab).classList.add("active");
  renderRecipeUsage();
});

function renderRecipeUsage() {
  if (!document.getElementById("tab-usage").classList.contains("active")) return;

  const selected = [...document.querySelectorAll("#building-list .building-item:not(.disabled)")].map(item => item.dataset.name);

  const mats = {};
  selected.forEach(name => {
    const b = BUILDING_DATA[name];
    if (!b) return;
    const speed = machineSpeeds[b.made_in] || 1;
    b.ingredients.forEach(ing => {
      if (!mats[ing.item]) mats[ing.item] = { totalRate: 0, perRecipe: {} };
      const rate = (ing.count / b.time) * speed;
      mats[ing.item].totalRate += rate;
      mats[ing.item].perRecipe[name] = (mats[ing.item].perRecipe[name] || 0) + rate;
    });
  });

  let entries = Object.entries(mats);
  entries.sort((a, b) => b[1].totalRate - a[1].totalRate);

  const thead = document.getElementById("usage-thead");
  const tbody = document.getElementById("usage-tbody");

  let headerHtml = "<tr><th>Material</th><th>Rate</th>";
  selected.forEach(name => {
    const iconSrc = ITEM_ICONS[name] ? `icons/${ITEM_ICONS[name]}.png` : "";
    const label = iconSrc ? `<img class="item-icon" src="${iconSrc}" title="${name}" alt="${name}">` : name;
    headerHtml += `<th colspan="3" class="recipe-cell">${label}</th>`;
  });
  headerHtml += "</tr>";
  thead.innerHTML = headerHtml;

  tbody.innerHTML = "";
  if (entries.length === 0) {
    tbody.innerHTML = '<tr><td colspan="' + (2 + selected.length * 3) + '" class="empty">Select buildings to see recipe usage.</td></tr>';
    return;
  }

  entries.forEach(([matName, info]) => {
    const tr = document.createElement("tr");
    const iconSrc = ITEM_ICONS[matName] ? `icons/${ITEM_ICONS[matName]}.png` : "";
    const totalStr = formatRateDisplay(info.totalRate);

    let html = `<td><img class="item-icon" src="${iconSrc}" title="${matName}" alt="${matName}"></td><td>${totalStr}</td>`;

    let remainder = info.totalRate;
    selected.forEach(name => {
      if (remainder <= 0) {
        html += `<td class="recipe-cell"></td><td class="recipe-arrow"></td><td class="recipe-cell"></td>`;
        return;
      }
      const consumed = info.perRecipe[name] || 0;
      const newRemainder = Math.max(0, remainder - consumed);
      if (consumed > 0) {
        html += `<td class="usage-consumed recipe-cell">${formatRateDisplay(consumed)}</td><td class="recipe-arrow">→</td>`;
      } else {
        html += `<td class="recipe-cell"></td><td class="recipe-arrow"></td>`;
      }
      html += `<td class="recipe-cell">${formatRateDisplay(newRemainder)}</td>`;
      remainder = newRemainder;
    });

    tr.innerHTML = html;
    tbody.appendChild(tr);
  });
}

onDataChange(update);
fetch("dsp_latest_flat.json").then(r => r.json()).then(build);
