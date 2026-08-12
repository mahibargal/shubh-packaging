(function () {
  "use strict";

  var CATEGORY_EMOJI = {
    containers: "\uD83E\uDD61", "meal-boxes": "\uD83C\uDF71", "carry-bags": "\uD83D\uDECD\uFE0F",
    cutlery: "\uD83C\uDF74", foil: "\uD83E\uDED8", cups: "\uD83E\uDD64",
    biodegradable: "\uD83C\uDF3F", accessories: "\uD83D\uDCE6"
  };

  var settings = {}, categories = [];

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function getParam(name) {
    var m = new RegExp("[?&]" + name + "=([^&]*)").exec(location.search);
    return m ? decodeURIComponent(m[1].replace(/\+/g, " ")) : "";
  }
  function categoryName(id) {
    for (var i = 0; i < categories.length; i++) if (categories[i].id === id) return categories[i].name;
    return id;
  }
  function waLink(message) {
    var num = (settings.whatsapp || "").replace(/[^0-9]/g, "");
    return "https://wa.me/" + num + "?text=" + encodeURIComponent(message);
  }

  function applyBranding() {
    document.documentElement.style.setProperty("--primary", settings.primaryColor || "#0f9d58");
    document.documentElement.style.setProperty("--accent", settings.accentColor || "#ff7043");
    var logo = $("brandLogo");
    if (logo) {
      var img = logo.querySelector("img");
      if (img) img.alt = (settings.businessName || "Shubh Enterprises") + " logo";
    }
    if ($("brandName")) $("brandName").textContent = settings.businessName || "Shubh Enterprises";
    if ($("brandTag")) $("brandTag").textContent = settings.tagline || "";
    $("waFloat").setAttribute("href", waLink("Hi " + (settings.businessName || "") + ", I have a packaging enquiry."));
  }

  function specRow(label, value) {
    if (!value) return "";
    return '<div class="spec-row"><span class="spec-label">' + esc(label) +
      '</span><span class="spec-value">' + esc(value) + '</span></div>';
  }

  function render(p) {
    document.title = p.name + " | " + (settings.businessName || "Shubh Enterprises");
    $("crumbName").textContent = p.name;

    var emoji = CATEGORY_EMOJI[p.category] || "\uD83D\uDCE6";
    var img = p.image
      ? '<img class="detail-main-img" src="' + esc(p.image) + '" alt="' + esc(p.name) + '" />'
      : '<div class="detail-main-img" style="display:grid;place-items:center;font-size:120px;background:linear-gradient(135deg,#eafaf1,#d8f3e3);">' + emoji + '</div>';

    var badge = p.featured ? '<span class="detail-badge">Popular</span>' : "";
    var code = p.code ? '<div class="detail-code">Product Code: ' + esc(p.code) + '</div>' : "";
    var price = p.price ? '<div class="detail-price">' + esc(p.price) + '</div>' : "";
    var desc = p.description
      ? '<p class="detail-desc">' + esc(p.description) + '</p>'
      : '<p class="detail-desc">Premium quality ' + esc(p.name) + ' designed for safe and durable food packaging.</p>';

    // Specifications table: standard fields + any custom specs.
    var rows = "";
    rows += specRow("Category", categoryName(p.category));
    rows += specRow("Available Sizes", p.sizes);
    rows += specRow("Wholesale Price", p.price);
    if (Array.isArray(p.specs)) {
      p.specs.forEach(function (s) { rows += specRow(s.label, s.value); });
    }
    var specCard = rows
      ? '<div class="spec-card"><h3>Specifications</h3>' + rows + '</div>'
      : "";

    var tags = (p.tags && p.tags.length)
      ? '<div class="detail-tags">' + p.tags.map(function (t) { return '<span>#' + esc(t) + '</span>'; }).join("") + '</div>'
      : "";

    var msg = "Hi, I'm interested in *" + p.name + "*" + (p.code ? " (Code: " + p.code + ")" : "") +
      (p.sizes ? " - Sizes: " + p.sizes : "") + ". Please share wholesale pricing and MOQ.";

    $("detailContent").innerHTML =
      '<div class="detail-grid">' +
        '<div class="detail-gallery">' + img + '</div>' +
        '<div class="detail-info">' +
          badge +
          '<div class="detail-cat">' + esc(categoryName(p.category)) + '</div>' +
          '<h1 class="detail-title">' + esc(p.name) + '</h1>' +
          code +
          desc +
          price +
          tags +
          specCard +
          '<div class="detail-actions">' +
            '<a class="btn btn-primary" href="' + waLink(msg) + '" target="_blank" rel="noopener">\uD83D\uDCAC Enquire on WhatsApp</a>' +
            '<a class="btn btn-outline" href="/#products">&#8592; Back to Products</a>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function renderNotFound() {
    $("detailContent").innerHTML =
      '<div class="detail-error"><div style="font-size:56px;">\uD83D\uDD0D</div>' +
      '<h2>Product not found</h2><p>The product you are looking for is not available.</p>' +
      '<a class="btn btn-primary" href="/#products" style="margin-top:16px;">Browse All Products</a></div>';
  }

  var id = getParam("id");

  Promise.all([
    fetch("/api/settings").then(function (r) { return r.json(); }),
    fetch("/api/products").then(function (r) { return r.json(); })
  ]).then(function (res) {
    settings = res[0] || {};
    categories = (res[1] && res[1].categories) || [];
    applyBranding();
    var products = (res[1] && res[1].products) || [];
    var p = products.filter(function (x) { return x.id === id; })[0];
    if (p) render(p); else renderNotFound();
  }).catch(function () {
    $("detailContent").innerHTML = '<div class="detail-error"><h2>Something went wrong</h2><p>Please try again.</p></div>';
  });
})();
