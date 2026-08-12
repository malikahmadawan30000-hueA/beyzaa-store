(function(){
  "use strict";

  const AISLES = ["Home & Living","Kitchen & Dining","Tech & Gadgets","Outdoor & Garden","Beauty & Care","Kids & Play"];

  const supabase = (SUPABASE_URL.startsWith("http"))
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

  let state = {
    products: [],
    cart: JSON.parse(localStorage.getItem("beyzaa_cart") || "[]"),
    view: "store",
    filterAisle: "all",
    searchTerm: ""
  };

  function fmt(n){ return fmtPrice(n); }
  function findProduct(id){ return state.products.find(x=>String(x.id)===String(id)); }
  function cartCount(){ return state.cart.reduce((s,i)=>s+i.qty,0); }
  function cartTotal(){
    return state.cart.reduce((s,i)=>{
      const prod = findProduct(i.id);
      return prod ? s + Number(prod.price)*i.qty : s;
    },0);
  }
  function saveCart(){ localStorage.setItem("beyzaa_cart", JSON.stringify(state.cart)); }

  let toastTimer;
  function showToast(msg){
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(()=>t.classList.remove("show"), 2200);
  }

  // ---------- DATA LOAD ----------
  async function loadProducts(){
    if(!supabase){
      showToast("Supabase not configured yet — see config.js");
      state.products = [];
      return;
    }
    const { data, error } = await supabase.from("products").select("*").order("created_at", {ascending:true});
    if(error){ showToast("Couldn't load products"); state.products = []; return; }
    state.products = data || [];
  }

  // ---------- RENDER: AISLES ----------
  function renderAisles(){
    const nav = document.getElementById("aisleNav");
    let html = `<button class="aisle-chip ${state.filterAisle==='all'?'active':''}" data-aisle="all">All categories</button>`;
    AISLES.forEach(a=>{
      html += `<button class="aisle-chip ${state.filterAisle===a?'active':''}" data-aisle="${a}">${a}</button>`;
    });
    nav.innerHTML = html;
    nav.querySelectorAll(".aisle-chip").forEach(btn=>{
      btn.addEventListener("click", ()=>{ state.filterAisle = btn.dataset.aisle; renderGrid(); renderAisles(); });
    });
  }

  function visibleProducts(){
    return state.products.filter(pr=>{
      const matchesAisle = state.filterAisle==="all" || pr.category===state.filterAisle;
      const term = state.searchTerm.trim().toLowerCase();
      const matchesSearch = !term || pr.name.toLowerCase().includes(term) || pr.category.toLowerCase().includes(term);
      return matchesAisle && matchesSearch;
    });
  }

  function renderGrid(){
    const grid = document.getElementById("productGrid");
    const list = visibleProducts();
    document.getElementById("gridHeading").textContent = state.filterAisle==="all" ? "All categories" : state.filterAisle;
    document.getElementById("gridCount").textContent = list.length + " item" + (list.length===1?"":"s");
    document.getElementById("statProducts").textContent = state.products.length;

    if(!supabase){
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">
        <div class="big">⚙️</div>
        <div>Store isn't connected to a database yet.<br>Add your Supabase URL and key in <span class="mono">config.js</span>.</div>
      </div>`;
      return;
    }

    if(list.length===0){
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">
        <div class="big">🔍</div>
        <div>Nothing here yet. Try another category or search term.</div>
      </div>`;
      return;
    }

    grid.innerHTML = list.map(pr=>`
      <div class="card" data-id="${pr.id}">
        ${pr.tag ? `<div class="card-tag ${pr.tag.toLowerCase()==='sale'?'sale':''}">${pr.tag}</div>` : ""}
        <div class="card-icon">${pr.icon}</div>
        <div class="card-body">
          <div class="card-cat">${pr.category}</div>
          <div class="card-name">${pr.name}</div>
          <div class="card-bottom">
            <div class="card-price mono">${fmt(pr.price)}</div>
            <div class="card-stock ${pr.stock<=5?'low':''}">${pr.stock<=0?'Out of stock':pr.stock+' left'}</div>
          </div>
          <button class="add-btn" data-add="${pr.id}" ${pr.stock<=0?'disabled':''}>${pr.stock<=0?'Out of stock':'Add to bag'}</button>
        </div>
      </div>
    `).join("");

    grid.querySelectorAll(".card-icon, .card-name, .card-cat").forEach(el=>{
      el.style.cursor="pointer";
      el.addEventListener("click", (e)=>openProductModal(e.target.closest(".card").dataset.id));
    });
    grid.querySelectorAll("[data-add]").forEach(btn=>{
      btn.addEventListener("click",(e)=>{ e.stopPropagation(); addToCart(btn.dataset.add,1); });
    });
  }

  function openProductModal(id){
    const pr = findProduct(id);
    if(!pr) return;
    document.getElementById("pm-name").textContent = pr.name;
    document.getElementById("productModalBody").innerHTML = `
      <div style="display:flex;gap:20px;flex-wrap:wrap;">
        <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:12px;
          width:130px;height:130px;display:flex;align-items:center;justify-content:center;font-size:60px;flex-shrink:0;">${pr.icon}</div>
        <div style="flex:1;min-width:190px;">
          <div class="card-cat" style="margin-bottom:8px;">${pr.category}</div>
          <div class="mono" style="font-size:21px;font-weight:600;margin-bottom:10px;color:var(--gold);">${fmt(pr.price)}</div>
          <p style="font-size:13.5px;color:var(--text-dim);line-height:1.6;margin:0 0 12px;">${pr.description || "No description yet."}</p>
          <div class="card-stock ${pr.stock<=5?'low':''}" style="margin-bottom:16px;">${pr.stock<=0?'Out of stock':pr.stock+' in stock'}</div>
          <button class="add-btn" id="modalAddBtn" ${pr.stock<=0?'disabled':''}>${pr.stock<=0?'Out of stock':'Add to bag'}</button>
        </div>
      </div>
    `;
    const addBtn = document.getElementById("modalAddBtn");
    if(addBtn) addBtn.addEventListener("click", ()=>{ addToCart(pr.id,1); closeModal("productModal"); });
    openModal("productModal");
  }

  // ---------- CART ----------
  function addToCart(id, qty){
    const pr = findProduct(id);
    if(!pr || pr.stock<=0) return;
    const existing = state.cart.find(i=>String(i.id)===String(id));
    const currentQty = existing ? existing.qty : 0;
    if(currentQty + qty > pr.stock){ showToast(`Only ${pr.stock} left of ${pr.name}`); return; }
    if(existing){ existing.qty += qty; } else { state.cart.push({id, qty}); }
    saveCart(); renderCartUI();
    showToast(pr.name + " added to bag");
  }
  function changeQty(id, delta){
    const item = state.cart.find(i=>String(i.id)===String(id));
    if(!item) return;
    const pr = findProduct(id);
    item.qty += delta;
    if(item.qty > (pr?pr.stock:99)){ item.qty -= delta; showToast("No more stock available"); return; }
    if(item.qty<=0){ state.cart = state.cart.filter(i=>String(i.id)!==String(id)); }
    saveCart(); renderCartUI();
  }
  function removeFromCart(id){
    state.cart = state.cart.filter(i=>String(i.id)!==String(id));
    saveCart(); renderCartUI();
  }

  function renderCartUI(){
    document.getElementById("cartCount").textContent = cartCount();
    const body = document.getElementById("cartBody");
    if(state.cart.length===0){
      body.innerHTML = `<div class="empty-state"><div class="big">🛍️</div>Your bag is empty.</div>`;
    } else {
      body.innerHTML = state.cart.map(item=>{
        const pr = findProduct(item.id);
        if(!pr) return "";
        return `
        <div class="cart-item" data-id="${pr.id}">
          <div class="ci-icon">${pr.icon}</div>
          <div class="ci-info">
            <div class="ci-name">${pr.name}</div>
            <div class="ci-price mono">${fmt(pr.price)}</div>
            <div class="qty-row">
              <button class="qty-btn" data-dec="${pr.id}">−</button>
              <span class="qty-val">${item.qty}</span>
              <button class="qty-btn" data-inc="${pr.id}">+</button>
              <button class="ci-remove" data-remove="${pr.id}">Remove</button>
            </div>
          </div>
        </div>`;
      }).join("");
      body.querySelectorAll("[data-inc]").forEach(b=>b.addEventListener("click",()=>changeQty(b.dataset.inc,1)));
      body.querySelectorAll("[data-dec]").forEach(b=>b.addEventListener("click",()=>changeQty(b.dataset.dec,-1)));
      body.querySelectorAll("[data-remove]").forEach(b=>b.addEventListener("click",()=>removeFromCart(b.dataset.remove)));
    }
    document.getElementById("cartSubtotal").textContent = fmt(cartTotal());
    document.getElementById("checkoutBtn").disabled = state.cart.length===0;
  }

  function openDrawer(){ document.getElementById("overlay").classList.add("show"); document.getElementById("cartDrawer").classList.add("show"); }
  function closeDrawer(){ document.getElementById("overlay").classList.remove("show"); document.getElementById("cartDrawer").classList.remove("show"); }
  function openModal(id){ document.getElementById("overlay").classList.add("show"); document.getElementById(id).classList.add("show"); }
  function closeModal(id){ document.getElementById("overlay").classList.remove("show"); document.getElementById(id).classList.remove("show"); }

  function openCheckout(){
    document.getElementById("co-total").textContent = fmt(cartTotal());
    closeDrawer();
    openModal("checkoutModal");
  }

  async function placeOrder(){
    if(!supabase){ showToast("Store isn't connected to a database yet"); return; }
    const name = document.getElementById("co-name").value.trim();
    const phone = document.getElementById("co-phone").value.trim();
    const address = document.getElementById("co-address").value.trim();
    if(!name || !phone || !address){ showToast("Please fill in all delivery details"); return; }
    if(state.cart.length===0){ showToast("Your bag is empty"); return; }

    const items = state.cart.map(i=>{
      const pr = findProduct(i.id);
      return {id:i.id, name:pr?pr.name:"Unknown", price:pr?Number(pr.price):0, qty:i.qty};
    });
    const total = cartTotal();
    const orderNumber = "BYZ-" + Date.now().toString(36).toUpperCase();

    const placeBtn = document.getElementById("placeOrderBtn");
    placeBtn.disabled = true; placeBtn.textContent = "Placing order…";

    const { error: orderError } = await supabase.from("orders").insert([{
      order_number: orderNumber, items, total,
      customer_name: name, customer_phone: phone, customer_address: address, status: "Placed"
    }]);

    placeBtn.disabled = false; placeBtn.textContent = "Place order";

    if(orderError){ showToast("Couldn't place order — try again"); return; }

    // decrement stock for each item
    for(const it of items){
      const pr = findProduct(it.id);
      if(pr){
        const newStock = Math.max(0, pr.stock - it.qty);
        await supabase.from("products").update({stock:newStock}).eq("id", pr.id);
        pr.stock = newStock;
      }
    }

    state.cart = [];
    saveCart(); renderCartUI(); renderGrid();

    closeModal("checkoutModal");
    document.getElementById("rc-id").textContent = orderNumber;
    document.getElementById("rc-total").textContent = fmt(total);
    openModal("receiptModal");

    document.getElementById("co-name").value="";
    document.getElementById("co-phone").value="";
    document.getElementById("co-address").value="";
  }

  function bindEvents(){
    document.getElementById("cartBtn").addEventListener("click", ()=>{ renderCartUI(); openDrawer(); });
    document.getElementById("closeCartBtn").addEventListener("click", closeDrawer);
    document.getElementById("overlay").addEventListener("click", ()=>{
      closeDrawer(); closeModal("productModal"); closeModal("checkoutModal"); closeModal("receiptModal");
    });
    document.getElementById("checkoutBtn").addEventListener("click", openCheckout);
    document.getElementById("closeModalBtn").addEventListener("click", ()=>closeModal("productModal"));
    document.getElementById("closeCheckoutBtn").addEventListener("click", ()=>closeModal("checkoutModal"));
    document.getElementById("closeReceiptBtn").addEventListener("click", ()=>closeModal("receiptModal"));
    document.getElementById("placeOrderBtn").addEventListener("click", placeOrder);
    document.getElementById("searchInput").addEventListener("input", (e)=>{ state.searchTerm = e.target.value; renderGrid(); });
  }

  async function init(){
    bindEvents();
    await loadProducts();
    renderAisles();
    renderGrid();
    renderCartUI();
  }

  init();
})();
