/* ============================================
   绿野丰农农业合作社 - 前端逻辑
   双层数据驱动：
     - data/app.json  → UI 文案（i18n 注入）
     - data/data.json → 业务数据（渲染）
   ============================================ */

(function () {
  "use strict";

  /* ---------- 工具函数 ---------- */

  function fetchJSON(path) {
    return fetch(path)
      .then(function (res) {
        if (!res.ok) {
          throw new Error("加载失败: " + path + " (" + res.status + ")");
        }
        return res.json();
      })
      .catch(function (err) {
        console.error(err);
        return null;
      });
  }

  function escapeHTML(str) {
    if (str == null) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg) {
    var toast = document.getElementById("toast");
    toast.textContent = msg;
    toast.classList.add("show");
    setTimeout(function () {
      toast.classList.remove("show");
    }, 2500);
  }

  // 按点分路径取值 getByPath(obj, "a.b.c")
  function getByPath(obj, path) {
    if (obj == null) return undefined;
    return path.split(".").reduce(function (acc, key) {
      return acc ? acc[key] : undefined;
    }, obj);
  }

  /* ---------- 全局状态 ---------- */
  var state = {
    app: null, // UI 文案 (app.json)
    data: null, // 业务数据 (data.json)
    carouselIndex: 0,
    carouselTimer: null,
    currentCategory: "all",
  };

  /* ============================================
     i18n 注入：根据 data-i18n 属性填充文案
     ============================================ */
  function applyI18n() {
    var app = state.app;
    if (!app) return;

    // 文本注入 [data-i18n="path.to.key"]
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      var val = getByPath(app, key);
      if (val != null) el.textContent = val;
    });

    // 属性注入 [data-i18n-attr="attrName:path.to.key"]
    document.querySelectorAll("[data-i18n-attr]").forEach(function (el) {
      var spec = el.getAttribute("data-i18n-attr");
      spec.split(",").forEach(function (pair) {
        var parts = pair.split(":");
        var attr = parts[0].trim();
        var keyPath = parts.slice(1).join(":").trim();
        var val = getByPath(app, keyPath);
        if (val != null) el.setAttribute(attr, val);
      });
    });

    // 导航菜单文案 [data-nav="index"]
    var nav = app.nav || [];
    document.querySelectorAll("[data-nav]").forEach(function (el) {
      var idx = parseInt(el.getAttribute("data-nav"), 10);
      if (nav[idx] != null) el.textContent = nav[idx];
    });
  }

  /* ============================================
     渲染：轮播（文案来自 app.json）
     ============================================ */
  function renderCarousel() {
    var slides = (state.app && state.app.carousel) || [];
    if (slides.length === 0) return;

    var track = document.getElementById("carouselTrack");
    var dots = document.getElementById("carouselDots");

    var slidesHTML = slides
      .map(function (slide) {
        return (
          '<div class="carousel-slide">' +
          '<div class="slide-bg" style="background-image:url(\'' +
          escapeHTML(slide.bg) +
          "')\"></div>" +
          '<div class="slide-overlay"></div>' +
          '<div class="carousel-content">' +
          "<h1>" +
          escapeHTML(slide.title) +
          "</h1>" +
          "<p>" +
          escapeHTML(slide.subtitle) +
          "</p>" +
          '<a class="btn" href="' +
          escapeHTML(slide.btnTarget) +
          '">' +
          escapeHTML(slide.btnText) +
          "</a>" +
          "</div></div>"
        );
      })
      .join("");

    var dotsHTML = slides
      .map(function (_, i) {
        return (
          '<span class="dot' +
          (i === 0 ? " active" : "") +
          '" data-index="' +
          i +
          '"></span>'
        );
      })
      .join("");

    track.innerHTML = slidesHTML;
    dots.innerHTML = dotsHTML;

    dots.querySelectorAll(".dot").forEach(function (dot) {
      dot.addEventListener("click", function () {
        goToSlide(parseInt(dot.getAttribute("data-index"), 10));
        restartTimer();
      });
    });
  }

  function goToSlide(index) {
    var total = (state.app && state.app.carousel || []).length;
    if (total === 0) return;
    state.carouselIndex = (index + total) % total;
    var track = document.getElementById("carouselTrack");
    track.style.transform = "translateX(-" + state.carouselIndex * 100 + "%)";
    document.querySelectorAll("#carouselDots .dot").forEach(function (dot, i) {
      dot.classList.toggle("active", i === state.carouselIndex);
    });
  }

  function nextSlide() {
    goToSlide(state.carouselIndex + 1);
  }

  function prevSlide() {
    goToSlide(state.carouselIndex - 1);
  }

  function startTimer() {
    state.carouselTimer = setInterval(nextSlide, 5000);
  }

  function restartTimer() {
    clearInterval(state.carouselTimer);
    startTimer();
  }

  /* ============================================
     渲染：合作社信息 + 统计 + 联系方式
     ============================================ */
  function renderCooperative() {
    var data = state.data;
    var app = state.app;
    if (!data || !data.cooperative) return;

    var coop = data.cooperative;

    // 统计数据
    var statsHTML = (coop.stats || [])
      .map(function (s) {
        return (
          '<div class="stat-item fade-in">' +
          '<div class="stat-value">' +
          escapeHTML(s.value) +
          '<span class="unit">' +
          escapeHTML(s.unit) +
          "</span></div>" +
          '<div class="stat-label">' +
          escapeHTML(s.label) +
          "</div>" +
          "</div>"
        );
      })
      .join("");
    document.getElementById("statsGrid").innerHTML = statsHTML;

    // 关于我们文字（文案片段来自 app.json，数据来自 data.json）
    var a = app.about;
    document.getElementById("aboutText").innerHTML =
      "<p>" +
      escapeHTML(coop.intro) +
      "</p>" +
      "<p>" +
      escapeHTML(a.paragraph2Prefix) +
      escapeHTML(coop.slogan) +
      escapeHTML(a.paragraph2Mid) +
      escapeHTML(coop.memberCount) +
      escapeHTML(a.paragraph2Suffix) +
      "</p>" +
      "<p>" +
      escapeHTML(a.paragraph3) +
      "</p>";

    // 荣誉列表
    var honorHTML = (coop.honor || [])
      .map(function (h) {
        return (
          '<div class="honor-item"><span class="icon">' +
          escapeHTML(a.honorIcon) +
          "</span>" +
          escapeHTML(h) +
          "</div>"
        );
      })
      .join("");
    document.getElementById("honorList").innerHTML = honorHTML;

    // 联系方式（标签来自 app.json，值来自 data.json）
    var contactHTML = "";
    (app.contact.items || []).forEach(function (item, i) {
      var val = "";
      if (i === 0) val = coop.location.address;
      else if (i === 1) val = coop.location.phone;
      else if (i === 2) val = coop.location.email;
      contactHTML +=
        '<div class="contact-item">' +
        '<div class="icon">' +
        escapeHTML(item.icon) +
        "</div>" +
        "<div><div class=\"label\">" +
        escapeHTML(item.label) +
        '</div><div class="value">' +
        escapeHTML(val) +
        "</div></div></div>";
    });
    document.getElementById("contactInfo").innerHTML = contactHTML;

    // 地图
    var lat = coop.location.latitude;
    var lng = coop.location.longitude;
    var mapHTML =
      '<iframe src="https://www.openstreetmap.org/export/embed.html?bbox=' +
      (lng - 0.02) +
      "%2C" +
      (lat - 0.02) +
      "%2C" +
      (lng + 0.02) +
      "%2C" +
      (lat + 0.02) +
      "&layer=mapnik&marker=" +
      lat +
      "%2C" +
      lng +
      '" loading="lazy"></iframe>';
    document.getElementById("contactMap").innerHTML = mapHTML;

    // 页脚社交（标签来自 app.json，值来自 data.json）
    var socialHTML =
      '<div class="social-item"><span class="icon">' +
      escapeHTML(app.social.wechat.icon) +
      "</span>" +
      escapeHTML(app.social.wechat.label) +
      ": " +
      escapeHTML(coop.social.wechat) +
      "</div>" +
      '<div class="social-item"><span class="icon">' +
      escapeHTML(app.social.douyin.icon) +
      "</span>" +
      escapeHTML(app.social.douyin.label) +
      ": " +
      escapeHTML(coop.social.douyin) +
      "</div>" +
      '<div class="social-item"><span class="icon">' +
      escapeHTML(app.social.weibo.icon) +
      "</span>" +
      escapeHTML(app.social.weibo.label) +
      ": " +
      escapeHTML(coop.social.weibo) +
      "</div>";
    document.getElementById("footerSocial").innerHTML = socialHTML;

    // 页脚地址与电话（标签来自 app.json）
    document.getElementById("footerAddress").textContent =
      app.footer.addressLabel + "：" + coop.location.address;
    document.getElementById("footerPhone").textContent =
      app.footer.phoneLabel + "：" + coop.location.phone;
  }

  /* ============================================
     渲染：产品列表
     ============================================ */
  function renderProducts() {
    var data = state.data;
    if (!data || !data.products) return;

    var cats = data.products.categories || [];

    // 分类按钮
    var filterHTML = cats
      .map(function (cat, i) {
        return (
          '<button class="filter-btn' +
          (i === 0 ? " active" : "") +
          '" data-cat="' +
          escapeHTML(cat.key) +
          '">' +
          escapeHTML(cat.name) +
          "</button>"
        );
      })
      .join("");
    document.getElementById("productFilter").innerHTML = filterHTML;

    document.querySelectorAll(".filter-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll(".filter-btn").forEach(function (b) {
          b.classList.remove("active");
        });
        btn.classList.add("active");
        state.currentCategory = btn.getAttribute("data-cat");
        renderProductList();
      });
    });

    renderProductList();
  }

  function renderProductList() {
    var data = state.data;
    var app = state.app;
    if (!data || !data.products) return;

    var grid = document.getElementById("productsGrid");
    var all = data.products.items || [];
    var filtered =
      state.currentCategory === "all"
        ? all
        : all.filter(function (p) {
            return p.category === state.currentCategory;
          });

    if (filtered.length === 0) {
      grid.innerHTML =
        '<div class="loading">' + escapeHTML(app.loading.productsEmpty) + "</div>";
      return;
    }

    grid.innerHTML = filtered
      .map(function (p) {
        var tagsHTML = (p.tags || [])
          .map(function (t) {
            return '<span class="tag">' + escapeHTML(t) + "</span>";
          })
          .join("");
        return (
          '<div class="product-card fade-in">' +
          '<div class="product-image">' +
          '<img src="' +
          escapeHTML(p.image) +
          '" alt="' +
          escapeHTML(p.name) +
          '" loading="lazy" />' +
          '<span class="product-stock ' +
          escapeHTML(p.stock) +
          '">' +
          escapeHTML(p.stock) +
          "</span></div>" +
          '<div class="product-info">' +
          '<div class="product-name">' +
          escapeHTML(p.name) +
          "</div>" +
          '<div class="product-tags">' +
          tagsHTML +
          "</div>" +
          '<div class="product-desc">' +
          escapeHTML(p.description) +
          "</div>" +
          '<div class="product-footer">' +
          '<div class="product-price">' +
          escapeHTML(p.price) +
          ' <span class="unit">' +
          escapeHTML(p.unit) +
          "</span></div>" +
          '<div class="product-spec">' +
          escapeHTML(p.spec) +
          "</div></div></div></div>"
        );
      })
      .join("");
  }

  /* ============================================
     渲染：新闻动态
     ============================================ */
  function renderNews() {
    var data = state.data;
    if (!data || !data.news) return;

    var list = document.getElementById("newsList");
    var news = data.news || [];

    list.innerHTML = news
      .map(function (n) {
        return (
          '<article class="news-card fade-in" data-id="' +
          escapeHTML(n.id) +
          '">' +
          '<div class="news-cover"><img src="' +
          escapeHTML(n.cover) +
          '" alt="' +
          escapeHTML(n.title) +
          '" loading="lazy" /></div>' +
          '<div class="news-body">' +
          '<span class="news-category">' +
          escapeHTML(n.category) +
          "</span>" +
          '<h3 class="news-title">' +
          escapeHTML(n.title) +
          "</h3>" +
          '<p class="news-summary">' +
          escapeHTML(n.summary) +
          "</p>" +
          '<div class="news-date">' +
          escapeHTML(n.date) +
          "</div>" +
          "</div></article>"
        );
      })
      .join("");

    list.querySelectorAll(".news-card").forEach(function (card) {
      card.addEventListener("click", function () {
        var id = card.getAttribute("data-id");
        var item = news.find(function (n) {
          return n.id === id;
        });
        if (item) showToast(item.title);
      });
    });
  }

  /* ============================================
     渲染：团队
     ============================================ */
  function renderTeam() {
    var data = state.data;
    if (!data || !data.team) return;

    var grid = document.getElementById("teamGrid");
    var team = data.team || [];

    grid.innerHTML = team
      .map(function (t) {
        return (
          '<div class="team-card fade-in">' +
          '<div class="team-avatar"><img src="' +
          escapeHTML(t.avatar) +
          '" alt="' +
          escapeHTML(t.name) +
          '" loading="lazy" /></div>' +
          '<div class="team-name">' +
          escapeHTML(t.name) +
          "</div>" +
          '<div class="team-title">' +
          escapeHTML(t.title) +
          "</div>" +
          '<p class="team-intro">' +
          escapeHTML(t.intro) +
          "</p></div>"
        );
      })
      .join("");
  }

  /* ============================================
     导航交互
     ============================================ */
  function initNavigation() {
    var navbar = document.getElementById("navbar");
    var navToggle = document.getElementById("navToggle");
    var navMenu = document.getElementById("navMenu");
    var links = navMenu.querySelectorAll("a");

    navToggle.addEventListener("click", function () {
      navToggle.classList.toggle("active");
      navMenu.classList.toggle("open");
    });

    links.forEach(function (link) {
      link.addEventListener("click", function () {
        navToggle.classList.remove("active");
        navMenu.classList.remove("open");
        links.forEach(function (l) {
          l.classList.remove("active");
        });
        link.classList.add("active");
      });
    });

    var sections = [];
    links.forEach(function (link) {
      var id = link.getAttribute("href").slice(1);
      var sec = document.getElementById(id);
      if (sec) sections.push({ id: id, el: sec, link: link });
    });

    window.addEventListener("scroll", function () {
      navbar.classList.toggle("scrolled", window.scrollY > 10);
      document
        .getElementById("backTop")
        .classList.toggle("show", window.scrollY > 400);

      var scrollPos = window.scrollY + 100;
      var current = sections[0];
      sections.forEach(function (s) {
        if (s.el.offsetTop <= scrollPos) current = s;
      });
      if (current) {
        links.forEach(function (l) {
          l.classList.remove("active");
        });
        current.link.classList.add("active");
      }
    });

    document.getElementById("backTop").addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ============================================
     轮播交互
     ============================================ */
  function initCarouselControls() {
    document.getElementById("carouselPrev").addEventListener("click", function () {
      prevSlide();
      restartTimer();
    });
    document.getElementById("carouselNext").addEventListener("click", function () {
      nextSlide();
      restartTimer();
    });

    var track = document.getElementById("carouselTrack");
    var startX = 0;
    var isTouching = false;

    track.addEventListener("touchstart", function (e) {
      startX = e.touches[0].clientX;
      isTouching = true;
      clearInterval(state.carouselTimer);
    });

    track.addEventListener("touchend", function (e) {
      if (!isTouching) return;
      var diff = e.changedTouches[0].clientX - startX;
      if (Math.abs(diff) > 40) {
        if (diff > 0) prevSlide();
        else nextSlide();
      }
      isTouching = false;
      startTimer();
    });

    var carousel = document.getElementById("carousel");
    carousel.addEventListener("mouseenter", function () {
      clearInterval(state.carouselTimer);
    });
    carousel.addEventListener("mouseleave", function () {
      startTimer();
    });
  }

  /* ============================================
     失败占位填充
     ============================================ */
  function fillErrorPlaceholders() {
    var app = state.app;
    if (!app || !app.loading) return;
    var L = app.loading;
    var setIfEmpty = function (id, text) {
      var el = document.getElementById(id);
      if (el && !el.innerHTML.trim()) {
        el.innerHTML = '<div class="loading">' + escapeHTML(text) + "</div>";
      }
    };
    setIfEmpty("productsGrid", L.productsFail);
    setIfEmpty("newsList", L.newsFail);
    setIfEmpty("teamGrid", L.teamFail);
  }

  /* ============================================
     初始化
     ============================================ */
  function init() {
    initNavigation();

    // 并行加载 UI 文案 + 业务数据
    Promise.all([
      fetchJSON("data/app.json"),
      fetchJSON("data/data.json"),
    ]).then(function (results) {
      var app = results[0];
      var data = results[1];

      // 文案加载失败则无法继续
      if (!app) {
        showToast("UI 文案加载失败，请通过本地服务器访问");
        return;
      }
      state.app = app;

      // 注入所有 UI 文案
      applyI18n();

      // 文案就绪后初始化轮播与交互
      renderCarousel();
      initCarouselControls();
      startTimer();

      // 业务数据加载失败时填充错误占位
      if (!data) {
        fillErrorPlaceholders();
        showToast("业务数据加载失败");
        return;
      }
      state.data = data;

      // 渲染所有业务数据区块
      renderCooperative();
      renderProducts();
      renderNews();
      renderTeam();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
