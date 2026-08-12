(function () {
  "use strict";

  var state = {
    settings: {},
    categories: [],
    products: [],
    reviews: [],
    activeCategory: "all",
    search: "",
    rating: 5
  };

  // Emoji fallbacks per category so cards look good even without images.
  var CATEGORY_EMOJI = {
    containers: "\uD83E\uDD61",
    "meal-boxes": "\uD83C\uDF71",
    "carry-bags": "\uD83D\uDECD\uFE0F",
    cutlery: "\uD83C\uDF74",
    foil: "\uD83E\uDED8",
    cups: "\uD83E\uDD64",
    biodegradable: "\uD83C\uDF3F",
    accessories: "\uD83D\uDCE6"
  };

  function $(id) { return document.getElementById(id); }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function waLink(message) {
    var num = (state.settings.whatsapp || "").replace(/[^0-9]/g, "");
    var text = encodeURIComponent(message || "Hi, I would like to enquire about your packaging products.");
    return "https://wa.me/" + num + "?text=" + text;
  }

  function categoryName(id) {
    for (var i = 0; i < state.categories.length; i++) {
      if (state.categories[i].id === id) return state.categories[i].name;
    }
    return id;
  }

  function setLogoAlt(id, name) {
    var el = $(id);
    if (!el) return;
    var img = el.querySelector("img");
    if (img) img.alt = (name || "Shubh Enterprises") + " logo";
  }

  function applySettings() {
    var s = state.settings;
    document.documentElement.style.setProperty("--primary", s.primaryColor || "#0f9d58");
    document.documentElement.style.setProperty("--accent", s.accentColor || "#ff7043");

    setLogoAlt("brandLogo", s.businessName);
    setLogoAlt("footerLogo", s.businessName);
    setText("brandName", s.businessName);
    setText("footerName", s.businessName);
    setText("footerName2", s.businessName);
    setText("brandTag", s.tagline);
    setText("footerTag", s.tagline);
    document.title = s.businessName + " | " + (s.tagline || "Wholesale Packaging");

    if (s.heroTitle) $("heroTitle").innerHTML = esc(s.heroTitle);
    setText("heroSubtitle", s.heroSubtitle);

    setText("statYears", (s.yearsExperience || "10") + "+");
    setText("statProducts", (s.productsCount || "150") + "+");
    setText("statClients", (s.clientsCount || "500") + "+");

    setText("aboutText", s.aboutText);
    setText("footerAbout", s.aboutText ? truncate(s.aboutText, 140) : "");
    setText("footerNote", s.footerNote);

    setText("cPhone", s.phone);
    setText("cEmail", s.email);
    setText("cAddress", s.address);
    setText("footerPhone", s.phone);
    setText("footerEmail", s.email);
    setText("footerAddress", s.address);

    if (s.gst) {
      $("cGstWrap").style.display = "flex";
      setText("cGst", s.gst);
    }

    var wa = waLink("Hi " + (s.businessName || "") + ", I'm interested in your wholesale food packaging products.");
    setHref("heroWhatsapp", wa);
    setHref("ctaWhatsapp", wa);
    setHref("waFloat", wa);

    var tel = "tel:" + (s.phone || "").replace(/\s/g, "");
    setHref("ctaCall", tel);

    $("year").textContent = new Date().getFullYear();

    renderWhy();
    renderTestimonials();
  }

  function truncate(t, n) { return t.length > n ? t.slice(0, n) + "..." : t; }
  function setText(id, val) { var el = $(id); if (el && val != null) el.textContent = val; }
  function setHref(id, val) { var el = $(id); if (el) el.setAttribute("href", val); }

  function renderWhy() {
    var grid = $("whyGrid");
    var items = state.settings.whyChooseUs || [];
    var icons = ["\uD83D\uDCE6", "\u2705", "\uD83D\uDCB0", "\u26A1", "\uD83C\uDF3F", "\uD83E\uDD1D"];
    grid.innerHTML = items.map(function (w, i) {
      return '<div class="why-card"><div class="why-icon">' + icons[i % icons.length] +
        '</div><h3>' + esc(w.title) + '</h3><p>' + esc(w.text) + '</p></div>';
    }).join("");
  }

  var carousel = { index: 0, perView: 1, count: 0, timer: null };

  function renderTestimonials() {
    var track = $("testiTrack");
    // Customer-submitted reviews first (newest), then the curated testimonials.
    var items = state.reviews.concat(state.settings.testimonials || []);
    carousel.count = items.length;

    if (!items.length) {
      track.innerHTML = '<div class="empty-state" style="width:100%;"><div style="font-size:44px;">\u2B50</div><p>No reviews yet. Be the first to share your experience!</p></div>';
      $("testiDots").innerHTML = "";
      updateCarouselControls();
      return;
    }

    track.innerHTML = items.map(function (t) {
      var initial = (t.name || "?").charAt(0).toUpperCase();
      var rating = t.rating >= 1 && t.rating <= 5 ? t.rating : 5;
      var stars = "";
      for (var i = 1; i <= 5; i++) stars += i <= rating ? "\u2605" : "\u2606";
      var date = t.date ? '<div class="testi-date">' + formatDate(t.date) + '</div>' : "";
      return '<div class="testi-card"><div class="testi-stars">' + stars + '</div>' +
        '<p class="testi-text">"' + esc(t.text) + '"</p>' +
        '<div class="testi-author"><div class="testi-avatar">' + initial + '</div>' +
        '<div><div class="name">' + esc(t.name) + '</div><div class="role">' + esc(t.role || "Customer") + '</div>' +
        date + '</div></div></div>';
    }).join("");

    setupCarousel();
  }

  function perViewForWidth() {
    var w = window.innerWidth;
    if (w <= 600) return 1;
    if (w <= 980) return 2;
    return 3;
  }

  function maxIndex() {
    return Math.max(0, carousel.count - carousel.perView);
  }

  function setupCarousel() {
    carousel.perView = perViewForWidth();
    if (carousel.index > maxIndex()) carousel.index = maxIndex();

    var track = $("testiTrack");
    var cards = track.querySelectorAll(".testi-card");
    var GAP = 24;
    var viewport = track.parentElement.clientWidth - 12; // account for padding
    var cardWidth = (viewport - GAP * (carousel.perView - 1)) / carousel.perView;
    cards.forEach(function (c) { c.style.width = cardWidth + "px"; });

    renderDots();
    applyCarousel();
    updateCarouselControls();
  }

  function applyCarousel() {
    var track = $("testiTrack");
    var card = track.querySelector(".testi-card");
    if (!card) { track.style.transform = "translateX(0)"; return; }
    var GAP = 24;
    var step = card.offsetWidth + GAP;
    track.style.transform = "translateX(" + (-carousel.index * step) + "px)";
    renderDots();
    updateCarouselControls();
  }

  function renderDots() {
    var dots = $("testiDots");
    var pages = maxIndex() + 1;
    if (carousel.count <= carousel.perView) { dots.innerHTML = ""; return; }
    var html = "";
    for (var i = 0; i < pages; i++) {
      html += '<button class="' + (i === carousel.index ? "active" : "") + '" data-dot="' + i + '" aria-label="Go to review ' + (i + 1) + '"></button>';
    }
    dots.innerHTML = html;
    dots.querySelectorAll("[data-dot]").forEach(function (b) {
      b.addEventListener("click", function () {
        carousel.index = parseInt(b.getAttribute("data-dot"), 10);
        applyCarousel();
        restartAutoplay();
      });
    });
  }

  function updateCarouselControls() {
    var prev = $("testiPrev");
    var next = $("testiNext");
    var disabled = carousel.count <= carousel.perView;
    var showNav = !disabled;
    prev.style.display = showNav ? "" : "none";
    next.style.display = showNav ? "" : "none";
    prev.disabled = carousel.index <= 0;
    next.disabled = carousel.index >= maxIndex();
  }

  function moveCarousel(dir) {
    var mi = maxIndex();
    carousel.index += dir;
    if (carousel.index < 0) carousel.index = mi; // wrap
    if (carousel.index > mi) carousel.index = 0;
    applyCarousel();
  }

  function restartAutoplay() {
    if (carousel.timer) clearInterval(carousel.timer);
    carousel.timer = setInterval(function () {
      if (carousel.count > carousel.perView) moveCarousel(1);
    }, 5000);
  }

  function wireCarousel() {
    $("testiPrev").addEventListener("click", function () { moveCarousel(-1); restartAutoplay(); });
    $("testiNext").addEventListener("click", function () { moveCarousel(1); restartAutoplay(); });

    var wrap = document.querySelector(".testi-carousel");
    if (wrap) {
      wrap.addEventListener("mouseenter", function () { if (carousel.timer) clearInterval(carousel.timer); });
      wrap.addEventListener("mouseleave", restartAutoplay);
    }

    var resizeT;
    window.addEventListener("resize", function () {
      clearTimeout(resizeT);
      resizeT = setTimeout(setupCarousel, 150);
    });
    restartAutoplay();
  }

  function formatDate(iso) {
    try {
      var d = new Date(iso);
      return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
    } catch (e) { return ""; }
  }

  function renderFilters() {
    var box = $("filters");
    var html = '<button class="chip active" data-cat="all">All</button>';
    state.categories.forEach(function (c) {
      html += '<button class="chip" data-cat="' + esc(c.id) + '">' + esc(c.name) + '</button>';
    });
    box.innerHTML = html;
    box.querySelectorAll(".chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        box.querySelectorAll(".chip").forEach(function (c) { c.classList.remove("active"); });
        chip.classList.add("active");
        state.activeCategory = chip.getAttribute("data-cat");
        renderProducts();
      });
    });
  }

  function renderProducts() {
    var grid = $("productGrid");
    var term = state.search.toLowerCase();
    var list = state.products.filter(function (p) {
      var matchCat = state.activeCategory === "all" || p.category === state.activeCategory;
      var hay = (p.name + " " + (p.description || "") + " " + (p.tags || []).join(" ") + " " + categoryName(p.category)).toLowerCase();
      var matchSearch = !term || hay.indexOf(term) !== -1;
      return matchCat && matchSearch;
    });

    if (!list.length) {
      grid.innerHTML = '<div class="empty-state"><div style="font-size:50px;">\uD83D\uDD0D</div><h3>No products found</h3><p>Try a different search or category.</p></div>';
      return;
    }

    grid.innerHTML = list.map(function (p) {
      var emoji = CATEGORY_EMOJI[p.category] || "\uD83D\uDCE6";
      var thumb = p.image
        ? '<img src="' + esc(p.image) + '" alt="' + esc(p.name) + '" loading="lazy" />'
        : '<span>' + emoji + '</span>';
      var badge = p.featured ? '<span class="product-badge">Popular</span>' : "";
      var href = "/product.html?id=" + encodeURIComponent(p.id);
      return '<a class="product-card" href="' + href + '">' +
        '<div class="product-thumb">' + badge + thumb + '</div>' +
        '<div class="product-body">' +
        '<span class="product-cat">' + esc(categoryName(p.category)) + '</span>' +
        '<h3>' + esc(p.name) + '</h3>' +
        '<p class="product-desc">' + esc(p.description || "") + '</p>' +
        '<div class="product-foot">' +
        '<span class="btn-viewdetails">View Details &#8594;</span>' +
        '</div></div></a>';
    }).join("");
  }

  function wireEvents() {
    $("searchInput").addEventListener("input", function (e) {
      state.search = e.target.value;
      renderProducts();
    });

    var hamburger = $("hamburger");
    var menu = $("mobileMenu");
    hamburger.addEventListener("click", function () { menu.classList.toggle("open"); });
    menu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { menu.classList.remove("open"); });
    });

    $("enquiryForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var name = $("fName").value.trim();
      var biz = $("fBusiness").value.trim();
      var msg = $("fMessage").value.trim();
      var full = "Hi " + (state.settings.businessName || "") + ",\n\n" +
        "Name: " + name + "\n" +
        (biz ? "Business: " + biz + "\n" : "") +
        "Requirement: " + msg;
      var num = (state.settings.whatsapp || "").replace(/[^0-9]/g, "");
      window.open("https://wa.me/" + num + "?text=" + encodeURIComponent(full), "_blank");
    });
  }

  function loadData() {
    return Promise.all([
      fetch("/api/settings").then(function (r) { return r.json(); }),
      fetch("/api/products").then(function (r) { return r.json(); }),
      fetch("/api/reviews").then(function (r) { return r.json(); })
    ]).then(function (res) {
      state.settings = res[0] || {};
      state.categories = (res[1] && res[1].categories) || [];
      state.products = (res[1] && res[1].products) || [];
      state.reviews = (res[2] && res[2].reviews) || [];
    });
  }

  function setRating(n) {
    state.rating = n;
    var stars = document.querySelectorAll("#starInput span");
    stars.forEach(function (s) {
      var v = parseInt(s.getAttribute("data-star"), 10);
      s.classList.toggle("on", v <= n);
    });
  }

  function wireReviewModal() {
    var modal = $("reviewModal");
    var open = function () { setRating(5); $("reviewMsg").textContent = ""; $("reviewMsg").className = "review-msg"; modal.classList.add("open"); };
    var close = function () { modal.classList.remove("open"); };

    $("writeReviewBtn").addEventListener("click", open);
    $("reviewClose").addEventListener("click", close);
    modal.addEventListener("click", function (e) { if (e.target === modal) close(); });

    document.querySelectorAll("#starInput span").forEach(function (s) {
      s.addEventListener("click", function () { setRating(parseInt(s.getAttribute("data-star"), 10)); });
    });

    $("reviewForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var name = $("rName").value.trim();
      var text = $("rText").value.trim();
      var msg = $("reviewMsg");
      if (!name || !text) { msg.textContent = "Please add your name and review."; msg.className = "review-msg error"; return; }
      var payload = { name: name, role: $("rRole").value.trim(), text: text, rating: state.rating };
      msg.textContent = "Submitting...";
      msg.className = "review-msg";
      fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }).then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
        .then(function (res) {
          if (res.ok && res.d.ok) {
            state.reviews.unshift(res.d.review);
            renderTestimonials();
            msg.textContent = "Thank you! Your review has been posted.";
            msg.className = "review-msg ok";
            $("reviewForm").reset();
            setRating(5);
            setTimeout(function () { modal.classList.remove("open"); }, 1400);
          } else {
            msg.textContent = (res.d && res.d.error) || "Could not submit review.";
            msg.className = "review-msg error";
          }
        }).catch(function () {
          msg.textContent = "Connection error. Please try again.";
          msg.className = "review-msg error";
        });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    wireEvents();
    wireReviewModal();
    wireCarousel();
    loadData().then(function () {
      applySettings();
      renderFilters();
      renderProducts();
    }).catch(function (err) {
      console.error("Failed to load data", err);
    });
  });
})();
