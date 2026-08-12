(function(){
  "use strict";

  const AISLES = ["Home & Living","Kitchen & Dining","Tech & Gadgets","Outdoor & Garden","Beauty & Care","Kids & Play"];
  const supabase = (SUPABASE_URL.startsWith("http"))
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

  let state = { products: [], orders: [], tab: "inventory" };

  function fmt(n){ return fmtPrice(n); }
  let toastTimer;
  function showToast(msg){
    const t = document.getElementById("toast");
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(()=>t.classList.remove("show"), 2200);
  }

  // ---------- PIN GATE ----------
  function checkSession(){
    return sessionStorage.getItem("beyzaa_admin_unlocked") === "1";
  }
  function unlock(){
    sessionStorage.setItem("beyzaa_admin_unlocked", "1");
    document.getElementById("loginShell").style.display = "none";
    document.getElementById("adminShellWrap").style.display = "block";
    boot();
  }
  document.getElementById("pinSubmit").addEventListener("click", tryPin);
  document.getElementById("pinInput").addEventListener("keydown", (e)=>{ if(e.key==="Enter") tryPin(); });
  function tryPin(){
    const val = document.getElementById("pinInput").value.trim();
    if(val === ADMIN_PIN){ unlock(); }
    else { document.getElementById("loginError").textContent = "Incorrect PIN — try again"; }
  }
  if(checkSession()){ unlock(); }

  // ---------- DATA ----------
  async function loadProducts(){
    if(!supabase) return;
    const { data, error } = await supabase.from("products").select("*").order("created_at", {ascending:true});
    if(!error) state.products = data || [];
  }
  async function loadOrders(){
    if(!supabase) return;
    const { data, error } = await supabase.from("orders").select("*").order("created_at", {ascending:false});
    if(!error) state.orders = data || [];
  }

  function renderStatCards(){
    const totalStock = state.products.reduce((s,p)=>s+p.stock,0);
    const totalRevenue = state.orders.reduce((s,o)=>s+Number(o.total),0);
    const lowStock = state.products.filter(p=>p.stock<=5).length;
    document.getElementById("statCards").innerHTML = `
      <div class="stat-card"><div class="n mono">${state.products.length}</div><div class="l">Items on shelves</div></div>
      <div class="stat-card"><div class="n mono">${totalStock}</div><div class="l">Units in stock</div></div>
      <div class="stat-card"><div class="n mono">${state.orders.length}</div><div class="l">Orders received</div></div>
      <div class="stat-card"><div class="n mono">${fmt(totalRevenue)}</div><div class="l">Revenue to date</div></div>
      <div class="stat-card"><div class="n mono" style="color:${lowStock>0?'var(--danger)':'var(--gold)'}">${lowStock}</div><div class="l">Low stock alerts</div></div>
    `;
  }

  function renderInventoryTable(){
    const body = document.getElementById("inventoryBody");
    if(!supabase){
      body.innerHTML = `<tr><td colspan="6">Connect Supabase in config.js to manage inventory.</td></tr>`;
      return;
    }
    body.innerHTML = state.products.map(pr=>`
      <tr data-id="${pr.id}">
        <td>${pr.icon} ${pr.name}</td>
        <td>${pr.category}</td>
        <td><input type="number" class="edit-price" value="${pr.price}" min="0"></td>
        <td><input type="number" class="edit-stock" value="${pr.stock}" min="0"></td>
        <td><input type="text" class="edit-tag" value="${pr.tag||''}" placeholder="—"></td>
        <td class="row-actions">
          <button class="link-btn save" data-save="${pr.id}">Save</button>
          <button class="link-btn danger" data-del="${pr.id}">Delete</button>
        </td>
      </tr>
    `).join("");

    body.querySelectorAll("[data-save]").forEach(btn=>{
      btn.addEventListener("click", async ()=>{
        const tr = btn.closest("tr");
        const id = tr.dataset.id;
        const price = Number(tr.querySelector(".edit-price").value) || 0;
        const stock = Number(tr.querySelector(".edit-stock").value) || 0;
        const tag = tr.querySelector(".edit-tag").value.trim();
        const { error } = await supabase.from("products").update({price, stock, tag}).eq("id", id);
        if(error){ showToast("Couldn't save changes"); return; }
        await loadProducts(); renderStatCards(); renderInventoryTable();
        showToast("Item updated");
      });
    });
    body.querySelectorAll("[data-del]").forEach(btn=>{
      btn.addEventListener("click", async ()=>{
        const id = btn.dataset.del;
        const pr = state.products.find(p=>String(p.id)===String(id));
        if(!confirm(`Remove "${pr.name}" from the shelves?`)) return;
        const { error } = await supabase.from("products").delete().eq("id", id);
        if(error){ showToast("Couldn't remove item"); return; }
        await loadProducts(); renderStatCards(); renderInventoryTable();
        showToast("Item removed");
      });
    });
  }

  async function addNewProduct(){
    if(!supabase){ showToast("Connect Supabase first"); return; }
    const name = document.getElementById("np-name").value.trim();
    const category = document.getElementById("np-aisle").value;
    const icon = document.getElementById("np-icon").value.trim() || "📦";
    const price = Number(document.getElementById("np-price").value) || 0;
    const stock = Number(document.getElementById("np-stock").value) || 0;
    const tag = document.getElementById("np-tag").value.trim();
    const description = document.getElementById("np-desc").value.trim();
    if(!name || price<=0){ showToast("Give the item a name and a price"); return; }

    const { error } = await supabase.from("products").insert([{name, category, icon, price, stock, tag, description}]);
    if(error){ showToast("Couldn't add item"); return; }

    await loadProducts(); renderStatCards(); renderInventoryTable();
    ["np-name","np-icon","np-price","np-stock","np-tag","np-desc"].forEach(id=>document.getElementById(id).value="");
    showToast(name + " added to the shelf");
  }

  function renderOrdersList(){
    const wrap = document.getElementById("ordersList");
    if(state.orders.length===0){
      wrap.innerHTML = `<div class="empty-state"><div class="big">🧾</div>No orders yet — once customers check out, they'll land here.</div>`;
      return;
    }
    wrap.innerHTML = state.orders.map(o=>`
      <div class="order-card">
        <div class="order-top">
          <span class="order-id">${o.order_number}</span>
          <span class="mono" style="color:var(--gold);">${fmt(o.total)}</span>
        </div>
        <div class="order-items">${(o.items||[]).map(i=>i.qty+"× "+i.name).join(", ")}</div>
        <div class="order-items" style="margin-top:6px;">${o.customer_name} · ${o.customer_phone} · ${o.customer_address}</div>
        <div class="order-items" style="margin-top:6px;color:var(--text-faint);">${new Date(o.created_at).toLocaleString()}</div>
      </div>
    `).join("");
  }

  function bindEvents(){
    document.getElementById("addProductBtn").addEventListener("click", addNewProduct);
    document.querySelectorAll(".admin-tab").forEach(tab=>{
      tab.addEventListener("click", ()=>{
        document.querySelectorAll(".admin-tab").forEach(t=>t.classList.remove("active"));
        tab.classList.add("active");
        state.tab = tab.dataset.tab;
        document.getElementById("adminInventoryTab").style.display = state.tab==="inventory" ? "block":"none";
        document.getElementById("adminOrdersTab").style.display = state.tab==="orders" ? "block":"none";
        if(state.tab==="orders") renderOrdersList();
      });
    });
    document.getElementById("np-aisle").innerHTML = AISLES.map(a=>`<option value="${a}">${a}</option>`).join("");
  }

  async function boot(){
    bindEvents();
    await Promise.all([loadProducts(), loadOrders()]);
    renderStatCards();
    renderInventoryTable();
    renderOrdersList();
  }
})();
