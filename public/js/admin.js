(function () {
  "use strict";

  var PASS_KEY = "shubh_admin_pass";
  var state = { settings: {}, categories: [], products: [], reviews: [] };

  function $(id) { return document.getElementById(id); }
  function pass() { return sessionStorage.getItem(PASS_KEY) || ""; }

  function authHeaders() {
    return { "Content-Type": "application/json", "x-admin-password": pass() };
  }

  function toast(msg, isError) {
    var t = $("toast");
    t.textContent = msg;
    t.className = "toast show" + (isError ? " error" : "");
    setTimeout(function () { t.className = "toast"; }, 2600);
  }

  function uid() {
    return "p" + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36);
  }

  function slug(str) {
    return String(str).toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  }

  // ---------- Auth ----------
  function showAdmin() {
    $("loginWrap").style.display = "none";
    $("adminApp").classList.add("active");
    loadAll();
  }

  $("loginForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var p = $("loginPass").value;
    fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: p })
    }).then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        if (res.ok && res.d.ok) {
          sessionStorage.setItem(PASS_KEY, p);
          showAdmin();
        } else {
          $("loginError").textContent = "Incorrect password. Try again.";
        }
      }).catch(function () { $("loginError").textContent = "Connection error."; });
  });

  $("logoutBtn").addEventListener("click", function () {
    sessionStorage.removeItem(PASS_KEY);
    location.reload();
  });

  // ---------- Tabs ----------
  document.querySelectorAll(".tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      document.querySelectorAll(".tab").forEach(function (t) { t.classList.remove("active"); });
      document.querySelectorAll(".panel").forEach(function (p) { p.classList.remove("active"); });
      tab.classList.add("active");
      $("panel-" + tab.getAttribute("data-panel")).classList.add("active");
    });
  });

  // ---------- Load ----------
  function loadAll() {
    Promise.all([
      fetch("/api/admin/settings", { headers: authHeaders() }).then(handle),
      fetch("/api/products").then(function (r) { return r.json(); }),
      fetch("/api/admin/reviews", { headers: authHeaders() }).then(handle)
    ]).then(function (res) {
      state.settings = res[0] || {};
      state.categories = (res[1] && res[1].categories) || [];
      state.products = (res[1] && res[1].products) || [];
      state.reviews = (res[2] && res[2].reviews) || [];
      $("adminBrand").textContent = state.settings.businessName || "Admin";
      renderProducts();
      renderCategories();
      renderReviews();
      fillSettings();
      renderWhy();
      renderTestimonials();
    }).catch(function (err) {
      if (String(err.message) === "401") {
        sessionStorage.removeItem(PASS_KEY);
        location.reload();
      } else {
        toast("Failed to load data", true);
      }
    });
  }

  function handle(r) {
    if (r.status === 401) throw new Error("401");
    return r.json();
  }

  // ---------- Products ----------
  function catName(id) {
    for (var i = 0; i < state.categories.length; i++) if (state.categories[i].id === id) return state.categories[i].name;
    return id;
  }

  function renderProducts() {
    var list = $("productList");
    if (!state.products.length) {
      list.innerHTML = '<div class="card" style="text-align:center;color:#5f6b66;">No products yet. Click "Add Product" to get started.</div>';
      return;
    }
    list.innerHTML = state.products.map(function (p) {
      var thumb = p.image ? '<img src="' + p.image + '" alt="" />' : "\uD83D\uDCE6";
      var badge = p.featured ? '<span class="p-tag">Popular</span>' : "";
      return '<div class="p-item">' +
        '<div class="p-thumb">' + thumb + '</div>' +
        '<div class="p-info"><h3>' + escapeHtml(p.name) + badge + '</h3>' +
        '<div class="meta">' + escapeHtml(catName(p.category)) + (p.price ? " &middot; " + escapeHtml(p.price) : "") +
        (p.sizes ? " &middot; " + escapeHtml(p.sizes) : "") + '</div></div>' +
        '<div class="p-actions">' +
        '<button class="btn btn-ghost btn-sm" data-edit="' + p.id + '">Edit</button>' +
        '<button class="btn btn-danger btn-sm" data-del="' + p.id + '">Delete</button>' +
        '</div></div>';
    }).join("");

    list.querySelectorAll("[data-edit]").forEach(function (b) {
      b.addEventListener("click", function () { openProductModal(b.getAttribute("data-edit")); });
    });
    list.querySelectorAll("[data-del]").forEach(function (b) {
      b.addEventListener("click", function () { deleteProduct(b.getAttribute("data-del")); });
    });
  }

  function fillCategorySelect() {
    var sel = $("p_category");
    sel.innerHTML = state.categories.map(function (c) {
      return '<option value="' + c.id + '">' + escapeHtml(c.name) + '</option>';
    }).join("");
  }

  function openProductModal(id) {
    fillCategorySelect();
    var p = null;
    if (id) { p = state.products.filter(function (x) { return x.id === id; })[0]; }
    $("modalTitle").textContent = p ? "Edit Product" : "Add Product";
    $("p_id").value = p ? p.id : "";
    $("p_name").value = p ? p.name : "";
    $("p_category").value = p ? p.category : (state.categories[0] && state.categories[0].id) || "";
    $("p_price").value = p ? (p.price || "") : "";
    $("p_code").value = p ? (p.code || "") : "";
    $("p_sizes").value = p ? (p.sizes || "") : "";
    $("p_description").value = p ? (p.description || "") : "";
    $("p_image").value = p ? (p.image || "") : "";
    $("p_tags").value = p && p.tags ? p.tags.join(", ") : "";
    $("p_featured").checked = p ? !!p.featured : false;
    renderSpecs(p && Array.isArray(p.specs) ? p.specs : []);
    $("productModal").classList.add("open");
  }

  function renderSpecs(specs) {
    var box = $("specList");
    box.innerHTML = specs.map(function (s) { return specItemHtml(s.label, s.value); }).join("");
    bindSpecRemovers();
  }
  function specItemHtml(label, value) {
    return '<div class="row-inline spec-item" style="margin-bottom:8px;">' +
      '<input type="text" class="spec-label-in" placeholder="Label (e.g. Material)" value="' + escapeAttr(label) + '" style="flex:1;" />' +
      '<input type="text" class="spec-value-in" placeholder="Value (e.g. PP)" value="' + escapeAttr(value) + '" style="flex:1;" />' +
      '<button type="button" class="btn btn-danger btn-sm spec-remove">&times;</button></div>';
  }
  function collectSpecs() {
    var out = [];
    document.querySelectorAll("#specList .spec-item").forEach(function (el) {
      var label = el.querySelector(".spec-label-in").value.trim();
      var value = el.querySelector(".spec-value-in").value.trim();
      if (label || value) out.push({ label: label, value: value });
    });
    return out;
  }
  function bindSpecRemovers() {
    document.querySelectorAll("#specList .spec-remove").forEach(function (b) {
      b.addEventListener("click", function () { b.parentElement.remove(); });
    });
  }
  $("addSpecBtn").addEventListener("click", function () {
    var specs = collectSpecs();
    specs.push({ label: "", value: "" });
    renderSpecs(specs);
  });

  function closeProductModal() { $("productModal").classList.remove("open"); }

  $("addProductBtn").addEventListener("click", function () { openProductModal(null); });
  $("cancelProductBtn").addEventListener("click", closeProductModal);
  $("productModal").addEventListener("click", function (e) {
    if (e.target === $("productModal")) closeProductModal();
  });

  $("saveProductBtn").addEventListener("click", function () {
    var name = $("p_name").value.trim();
    if (!name) { toast("Product name is required", true); return; }
    var id = $("p_id").value || uid();
    var tags = $("p_tags").value.split(",").map(function (t) { return t.trim(); }).filter(Boolean);
    var product = {
      id: id,
      name: name,
      category: $("p_category").value,
      price: $("p_price").value.trim(),
      code: $("p_code").value.trim(),
      sizes: $("p_sizes").value.trim(),
      description: $("p_description").value.trim(),
      image: $("p_image").value.trim(),
      tags: tags,
      specs: collectSpecs(),
      featured: $("p_featured").checked
    };
    var idx = -1;
    for (var i = 0; i < state.products.length; i++) if (state.products[i].id === id) idx = i;
    if (idx >= 0) state.products[idx] = product; else state.products.push(product);
    saveProducts(function () { closeProductModal(); renderProducts(); toast("Product saved"); });
  });

  function deleteProduct(id) {
    var p = state.products.filter(function (x) { return x.id === id; })[0];
    if (!confirm('Delete "' + (p ? p.name : "this product") + '"?')) return;
    state.products = state.products.filter(function (x) { return x.id !== id; });
    saveProducts(function () { renderProducts(); toast("Product deleted"); });
  }

  function saveProducts(cb) {
    fetch("/api/products", {
      method: "PUT",
      headers: authHeaders(),
      body: JSON.stringify({ categories: state.categories, products: state.products })
    }).then(handle).then(function () { if (cb) cb(); })
      .catch(function () { toast("Save failed", true); });
  }

  // ---------- Categories ----------
  function renderCategories() {
    var box = $("catList");
    box.innerHTML = state.categories.map(function (c, i) {
      return '<span class="cat-pill">' + escapeHtml(c.name) +
        '<button data-cat-idx="' + i + '" title="Remove">&times;</button></span>';
    }).join("");
    box.querySelectorAll("[data-cat-idx]").forEach(function (b) {
      b.addEventListener("click", function () {
        var idx = parseInt(b.getAttribute("data-cat-idx"), 10);
        state.categories.splice(idx, 1);
        renderCategories();
      });
    });
  }

  $("addCatBtn").addEventListener("click", function () {
    var name = $("newCatName").value.trim();
    if (!name) return;
    var id = slug(name);
    if (state.categories.some(function (c) { return c.id === id; })) { toast("Category already exists", true); return; }
    state.categories.push({ id: id, name: name });
    $("newCatName").value = "";
    renderCategories();
  });

  $("saveCatsBtn").addEventListener("click", function () {
    saveProducts(function () { toast("Categories saved"); });
  });

  // ---------- Reviews ----------
  function renderReviews() {
    var list = $("reviewList");
    if (!state.reviews.length) {
      list.innerHTML = '<div style="text-align:center;color:#5f6b66;padding:20px;">No customer reviews yet.</div>';
      return;
    }
    list.innerHTML = state.reviews.map(function (r) {
      var rating = r.rating >= 1 && r.rating <= 5 ? r.rating : 5;
      var stars = "";
      for (var i = 1; i <= 5; i++) stars += i <= rating ? "\u2605" : "\u2606";
      var hidden = r.approved === false;
      var date = r.date ? new Date(r.date).toLocaleDateString() : "";
      return '<div class="p-item" style="' + (hidden ? "opacity:.55;" : "") + '">' +
        '<div class="p-thumb">' + escapeHtml((r.name || "?").charAt(0).toUpperCase()) + '</div>' +
        '<div class="p-info"><h3>' + escapeHtml(r.name) +
        (r.role ? ' <span class="p-tag" style="background:#eef3f0;color:#5f6b66;">' + escapeHtml(r.role) + '</span>' : "") +
        (hidden ? ' <span class="p-tag" style="background:#fdecea;color:#e53935;">Hidden</span>' : "") + '</h3>' +
        '<div class="meta" style="color:#ffb400;">' + stars + ' <span style="color:#5f6b66;">' + date + '</span></div>' +
        '<div class="meta" style="margin-top:4px;">' + escapeHtml(r.text) + '</div></div>' +
        '<div class="p-actions">' +
        '<button class="btn btn-ghost btn-sm" data-toggle-rev="' + r.id + '">' + (hidden ? "Show" : "Hide") + '</button>' +
        '<button class="btn btn-danger btn-sm" data-del-rev="' + r.id + '">Delete</button>' +
        '</div></div>';
    }).join("");

    list.querySelectorAll("[data-toggle-rev]").forEach(function (b) {
      b.addEventListener("click", function () { toggleReview(b.getAttribute("data-toggle-rev")); });
    });
    list.querySelectorAll("[data-del-rev]").forEach(function (b) {
      b.addEventListener("click", function () { deleteReview(b.getAttribute("data-del-rev")); });
    });
  }

  function toggleReview(id) {
    state.reviews.forEach(function (r) { if (r.id === id) r.approved = r.approved === false; });
    saveReviews(function () { renderReviews(); toast("Review updated"); });
  }

  function deleteReview(id) {
    if (!confirm("Delete this review permanently?")) return;
    state.reviews = state.reviews.filter(function (r) { return r.id !== id; });
    saveReviews(function () { renderReviews(); toast("Review deleted"); });
  }

  function saveReviews(cb) {
    fetch("/api/reviews", {
      method: "PUT",
      headers: authHeaders(),
      body: JSON.stringify({ reviews: state.reviews })
    }).then(handle).then(function () { if (cb) cb(); })
      .catch(function () { toast("Save failed", true); });
  }

  $("refreshReviewsBtn").addEventListener("click", function () {
    fetch("/api/admin/reviews", { headers: authHeaders() }).then(handle).then(function (d) {
      state.reviews = (d && d.reviews) || [];
      renderReviews();
      toast("Reviews refreshed");
    }).catch(function () { toast("Refresh failed", true); });
  });

  // ---------- Settings ----------
  function fillSettings() {
    var s = state.settings;
    setVal("s_businessName", s.businessName);
    setVal("s_tagline", s.tagline);
    setVal("s_phone", s.phone);
    setVal("s_whatsapp", s.whatsapp);
    setVal("s_email", s.email);
    setVal("s_gst", s.gst);
    setVal("s_address", s.address);
    setVal("s_heroTitle", s.heroTitle);
    setVal("s_heroSubtitle", s.heroSubtitle);
    setVal("s_yearsExperience", s.yearsExperience);
    setVal("s_productsCount", s.productsCount);
    setVal("s_clientsCount", s.clientsCount);
    setVal("s_primaryColor", s.primaryColor || "#0f9d58");
    setVal("s_accentColor", s.accentColor || "#ff7043");
    setVal("s_aboutText", s.aboutText);
    setVal("s_footerNote", s.footerNote);
    setVal("s_adminPassword", "");
  }

  function setVal(id, v) { var el = $(id); if (el) el.value = v == null ? "" : v; }

  function collectSettings() {
    var s = Object.assign({}, state.settings);
    s.businessName = $("s_businessName").value.trim();
    s.tagline = $("s_tagline").value.trim();
    s.phone = $("s_phone").value.trim();
    s.whatsapp = $("s_whatsapp").value.replace(/[^0-9]/g, "");
    s.email = $("s_email").value.trim();
    s.gst = $("s_gst").value.trim();
    s.address = $("s_address").value.trim();
    s.heroTitle = $("s_heroTitle").value.trim();
    s.heroSubtitle = $("s_heroSubtitle").value.trim();
    s.yearsExperience = $("s_yearsExperience").value.trim();
    s.productsCount = $("s_productsCount").value.trim();
    s.clientsCount = $("s_clientsCount").value.trim();
    s.primaryColor = $("s_primaryColor").value;
    s.accentColor = $("s_accentColor").value;
    s.aboutText = $("s_aboutText").value.trim();
    s.footerNote = $("s_footerNote").value.trim();
    s.whyChooseUs = collectWhy();
    s.testimonials = collectTestimonials();
    var newPass = $("s_adminPassword").value.trim();
    if (newPass) s.adminPassword = newPass; else delete s.adminPassword;
    return s;
  }

  function saveSettings(cb) {
    var payload = collectSettings();
    fetch("/api/settings", {
      method: "PUT",
      headers: authHeaders(),
      body: JSON.stringify(payload)
    }).then(handle).then(function () {
      // Keep local copy in sync (without clobbering password state).
      state.settings = Object.assign({}, state.settings, payload);
      var np = $("s_adminPassword").value.trim();
      if (np) sessionStorage.setItem(PASS_KEY, np);
      $("s_adminPassword").value = "";
      if (cb) cb();
    }).catch(function () { toast("Save failed", true); });
  }

  $("saveSettingsBtn").addEventListener("click", function () {
    saveSettings(function () { $("adminBrand").textContent = $("s_businessName").value; toast("Business info saved"); });
  });
  $("saveContentBtn").addEventListener("click", function () {
    saveSettings(function () { toast("Content saved"); });
  });

  // ---------- Why Choose Us (repeatable) ----------
  function renderWhy() {
    var box = $("whyList");
    var items = state.settings.whyChooseUs || [];
    box.innerHTML = items.map(function (w, i) { return whyItemHtml(w, i); }).join("");
    bindRemovers(box, "why");
  }
  function whyItemHtml(w, i) {
    return '<div class="repeat-item" data-why="' + i + '">' +
      '<button class="remove" data-remove-why="' + i + '">Remove</button>' +
      '<div class="field"><label>Title</label><input type="text" class="why-title" value="' + escapeAttr(w.title) + '" /></div>' +
      '<div class="field" style="margin:0;"><label>Text</label><textarea class="why-text">' + escapeHtml(w.text) + '</textarea></div>' +
      '</div>';
  }
  function collectWhy() {
    var out = [];
    document.querySelectorAll("#whyList .repeat-item").forEach(function (el) {
      var title = el.querySelector(".why-title").value.trim();
      var text = el.querySelector(".why-text").value.trim();
      if (title || text) out.push({ title: title, text: text });
    });
    return out;
  }
  $("addWhyBtn").addEventListener("click", function () {
    state.settings.whyChooseUs = collectWhy();
    state.settings.whyChooseUs.push({ title: "", text: "" });
    renderWhy();
  });

  // ---------- Testimonials (repeatable) ----------
  function renderTestimonials() {
    var box = $("testiList");
    var items = state.settings.testimonials || [];
    box.innerHTML = items.map(function (t, i) { return testiItemHtml(t, i); }).join("");
    bindRemovers(box, "testi");
  }
  function testiItemHtml(t, i) {
    return '<div class="repeat-item" data-testi="' + i + '">' +
      '<button class="remove" data-remove-testi="' + i + '">Remove</button>' +
      '<div class="grid-2">' +
      '<div class="field"><label>Name</label><input type="text" class="testi-name" value="' + escapeAttr(t.name) + '" /></div>' +
      '<div class="field"><label>Role</label><input type="text" class="testi-role" value="' + escapeAttr(t.role) + '" /></div>' +
      '</div>' +
      '<div class="field" style="margin:0;"><label>Review</label><textarea class="testi-text">' + escapeHtml(t.text) + '</textarea></div>' +
      '</div>';
  }
  function collectTestimonials() {
    var out = [];
    document.querySelectorAll("#testiList .repeat-item").forEach(function (el) {
      var name = el.querySelector(".testi-name").value.trim();
      var role = el.querySelector(".testi-role").value.trim();
      var text = el.querySelector(".testi-text").value.trim();
      if (name || text) out.push({ name: name, role: role, text: text });
    });
    return out;
  }
  $("addTestiBtn").addEventListener("click", function () {
    state.settings.testimonials = collectTestimonials();
    state.settings.testimonials.push({ name: "", role: "", text: "" });
    renderTestimonials();
  });

  function bindRemovers(box, kind) {
    box.querySelectorAll("[data-remove-" + kind + "]").forEach(function (b) {
      b.addEventListener("click", function () {
        var idx = parseInt(b.getAttribute("data-remove-" + kind), 10);
        if (kind === "why") { state.settings.whyChooseUs = collectWhy(); state.settings.whyChooseUs.splice(idx, 1); renderWhy(); }
        else { state.settings.testimonials = collectTestimonials(); state.settings.testimonials.splice(idx, 1); renderTestimonials(); }
      });
    });
  }

  // ---------- Utils ----------
  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function escapeAttr(str) {
    return escapeHtml(str).replace(/"/g, "&quot;");
  }

  // ---------- Init ----------
  if (pass()) {
    // Verify existing session still valid.
    fetch("/api/admin/settings", { headers: authHeaders() }).then(function (r) {
      if (r.ok) showAdmin(); else { sessionStorage.removeItem(PASS_KEY); }
    }).catch(function () {});
  }
})();
