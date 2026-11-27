/* ============================================================
   Mohamed Jafir Ashraf — portfolio behaviour
   Theme, navigation, reveals, counters, project accordion.
   ============================================================ */

(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- Theme ---------- */

  var themeToggle = document.getElementById("theme-toggle");
  var themeColor = document.getElementById("theme-color");
  var systemDark = window.matchMedia("(prefers-color-scheme: dark)");

  function storedTheme() {
    try {
      return localStorage.getItem("theme");
    } catch (error) {
      return null;
    }
  }

  function isDark() {
    return root.dataset.theme !== "light";
  }

  function applyTheme(dark, persist) {
    if (dark) {
      delete root.dataset.theme;
    } else {
      root.dataset.theme = "light";
    }

    if (themeToggle) {
      themeToggle.setAttribute("aria-pressed", String(dark));
    }

    if (themeColor) {
      themeColor.setAttribute("content", dark ? "#08090b" : "#f5f5f0");
    }

    if (persist) {
      try {
        localStorage.setItem("theme", dark ? "dark" : "light");
      } catch (error) {}
    }
  }

  applyTheme(storedTheme() ? storedTheme() === "dark" : systemDark.matches, false);

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      applyTheme(!isDark(), true);
    });
  }

  systemDark.addEventListener("change", function (event) {
    if (!storedTheme()) {
      applyTheme(event.matches, false);
    }
  });

  /* ---------- Header scroll state ---------- */

  var header = document.getElementById("site-header");

  function onScrollHeader() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 8);
  }

  onScrollHeader();
  window.addEventListener("scroll", onScrollHeader, { passive: true });

  /* ---------- Mobile navigation ---------- */

  var menuBtn = document.getElementById("menu-btn");
  var nav = document.getElementById("primary-nav");

  function setMenu(open) {
    if (!header || !menuBtn || !nav) return;

    header.classList.toggle("menu-open", open);
    document.body.classList.toggle("no-scroll", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }

  if (menuBtn && nav && header) {
    menuBtn.addEventListener("click", function () {
      setMenu(!header.classList.contains("menu-open"));
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) setMenu(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && header.classList.contains("menu-open")) {
        setMenu(false);
        menuBtn.focus();
      }
    });

    document.addEventListener("click", function (event) {
      if (header.classList.contains("menu-open") && !header.contains(event.target)) {
        setMenu(false);
      }
    });

    var desktop = window.matchMedia("(min-width: 861px)");
    desktop.addEventListener("change", function (event) {
      if (event.matches) setMenu(false);
    });
  }

  /* ---------- Scroll reveals ---------- */

  var revealItems = document.querySelectorAll(".reveal");

  if ("IntersectionObserver" in window && !reduceMotion.matches) {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        });
      },
      { root: null, rootMargin: "0px 0px -10% 0px", threshold: 0.08 }
    );

    revealItems.forEach(function (el) {
      revealObserver.observe(el);
    });
  } else {
    revealItems.forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  /* ---------- Metric counters ---------- */

  var counters = document.querySelectorAll(".metric-value[data-count]");

  if (!reduceMotion.matches && "IntersectionObserver" in window) {
    counters.forEach(function (el) {
      el.textContent = "0";
    });
  }

  function runCounter(el) {
    if (!el || el.dataset.counted === "true") return;
    el.dataset.counted = "true";

    var target = Number(el.getAttribute("data-count")) || 0;

    if (reduceMotion.matches) {
      el.textContent = String(target);
      return;
    }

    var duration = 1200 + target * 90;
    var start = performance.now();

    function tick(now) {
      var progress = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = String(Math.round(target * eased));
      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        el.textContent = String(target);
      }
    }

    requestAnimationFrame(tick);
  }

  if ("IntersectionObserver" in window) {
    var counterObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          runCounter(entry.target);
          counterObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.6 }
    );

    counters.forEach(function (el) {
      counterObserver.observe(el);
    });
  } else {
    counters.forEach(runCounter);
  }

  /* ---------- Project accordion ---------- */

  var projects = Array.prototype.slice.call(document.querySelectorAll(".work-list .project"));

  projects.forEach(function (project) {
    project.addEventListener("toggle", function () {
      if (!project.open) return;
      projects.forEach(function (other) {
        if (other !== project && other.open) other.open = false;
      });
    });
  });

  /* ---------- Active section link ---------- */

  var navLinks = nav ? Array.prototype.slice.call(nav.querySelectorAll("a")) : [];
  var sections = navLinks
    .map(function (link) {
      var id = link.getAttribute("href");
      return id && id.charAt(0) === "#" ? document.querySelector(id) : null;
    })
    .filter(Boolean);

  var scrollQueued = false;

  function updateActiveLink() {
    scrollQueued = false;
    if (!sections.length) return;

    var mark = window.scrollY + Math.max(160, window.innerHeight * 0.3);
    var activeId = "";

    sections.forEach(function (section) {
      if (section.offsetTop <= mark) activeId = section.id;
    });

    navLinks.forEach(function (link) {
      link.classList.toggle("is-active", link.getAttribute("href") === "#" + activeId);
    });
  }

  function queueActiveLink() {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(updateActiveLink);
  }

  updateActiveLink();
  window.addEventListener("scroll", queueActiveLink, { passive: true });
  window.addEventListener("resize", queueActiveLink);

  /* ---------- Hero pointer parallax ---------- */

  var hero = document.querySelector(".hero");
  var glow = document.querySelector(".hero-glow");

  if (hero && glow && !reduceMotion.matches && window.matchMedia("(pointer: fine)").matches) {
    var targetX = 0;
    var targetY = 0;
    var currentX = 0;
    var currentY = 0;
    var glowFrame = null;

    function animateGlow() {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      glow.style.transform = "translate3d(" + currentX.toFixed(1) + "px," + currentY.toFixed(1) + "px,0)";

      if (Math.abs(targetX - currentX) > 0.5 || Math.abs(targetY - currentY) > 0.5) {
        glowFrame = requestAnimationFrame(animateGlow);
      } else {
        glowFrame = null;
      }
    }

    hero.addEventListener("pointermove", function (event) {
      var rect = hero.getBoundingClientRect();
      var relX = (event.clientX - rect.left) / rect.width - 0.5;
      var relY = (event.clientY - rect.top) / rect.height - 0.5;
      targetX = relX * 46;
      targetY = relY * 26;

      if (!glowFrame) glowFrame = requestAnimationFrame(animateGlow);
    });

    hero.addEventListener("pointerleave", function () {
      targetX = 0;
      targetY = 0;
      if (!glowFrame) glowFrame = requestAnimationFrame(animateGlow);
    });
  }

  /* ---------- Footer year ---------- */

  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
