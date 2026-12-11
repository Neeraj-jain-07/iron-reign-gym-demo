/* IRON REIGN — Elite Fitness Club
   Vanilla JS, no dependencies. Every module is optional: the page is
   readable without JS, and each init guards against missing markup. */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var clamp = function (v, min, max) { return Math.min(max, Math.max(min, v)); };

  /* ---------- Preloader ---------- */
  function initLoader() {
    var loader = $(".loader");
    var num = $("#loader-num");
    var bar = $(".loader-bar");
    var hero = $("#hero-img");
    if (!loader) { root.classList.add("is-loaded"); return; }

    if (reduceMotion) {
      root.classList.add("is-loaded");
      loader.style.display = "none";
      return;
    }

    var minTime = 1200;
    var maxTime = 2800;
    var start = performance.now();
    var heroReady = !hero || (hero.complete && hero.naturalWidth > 0);
    var done = false;

    if (!heroReady && hero) {
      hero.addEventListener("load", function () { heroReady = true; }, { once: true });
      hero.addEventListener("error", function () { heroReady = true; }, { once: true });
    }

    function finish() {
      if (done) return;
      done = true;
      root.classList.add("is-loaded");
      setTimeout(function () { loader.style.display = "none"; }, 1200);
    }

    function tick(now) {
      var elapsed = now - start;
      // Progress eases towards 90% until the hero image is ready, then completes.
      var target = heroReady || elapsed > maxTime ? 1 : 0.9;
      var t = clamp(elapsed / minTime, 0, 1);
      var p = target * (1 - Math.pow(1 - t, 3));
      num.textContent = String(Math.round(p * 100));
      bar.style.setProperty("--p", p.toFixed(3));
      if (p >= 1) { setTimeout(finish, 160); return; }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    // Safety net in case animation frames are throttled (background tab).
    setTimeout(finish, maxTime + 600);
  }

  /* ---------- Header, mobile menu ---------- */
  function initHeader() {
    var header = $("#header");
    var btn = $("#menu-btn");
    var nav = $("#nav");
    if (!header) return;

    function onScroll() { header.classList.toggle("is-scrolled", window.scrollY > 24); }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (!btn || !nav) return;

    function setMenu(open) {
      header.classList.toggle("menu-open", open);
      btn.setAttribute("aria-expanded", String(open));
      btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      root.style.overflow = open ? "hidden" : "";
    }

    btn.addEventListener("click", function () {
      setMenu(btn.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && header.classList.contains("menu-open")) {
        setMenu(false);
        btn.focus();
      }
    });
    window.matchMedia("(min-width: 1101px)").addEventListener("change", function (mq) {
      if (mq.matches) setMenu(false);
    });
  }

  /* ---------- Active nav link ---------- */
  function initNavSpy() {
    var links = $$("[data-nav]");
    if (!links.length || !("IntersectionObserver" in window)) return;

    var map = {};
    links.forEach(function (a) { map[a.dataset.nav] = a; });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (a) { a.removeAttribute("aria-current"); });
        var link = map[entry.target.id];
        if (link) link.setAttribute("aria-current", "true");
      });
    }, { rootMargin: "-45% 0px -50% 0px" });

    // Watch every section so ones without a nav link (About, BMI, FAQ...) clear the highlight.
    $$("main > section").forEach(function (section) { io.observe(section); });
  }

  /* ---------- Scroll reveals ---------- */
  function initReveals() {
    var els = $$("[data-reveal]");
    if (reduceMotion || !("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add("is-visible", "is-done"); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var siblings = $$(":scope > [data-reveal]", el.parentElement);
        var i = Math.max(0, siblings.indexOf(el));
        el.style.setProperty("--delay", Math.min(i * 0.09, 0.45) + "s");
        el.classList.add("is-visible");
        if (el.dataset.reveal === "image") {
          el.addEventListener("transitionend", function handler(e) {
            if (e.propertyName !== "clip-path") return;
            el.classList.add("is-done");
            el.removeEventListener("transitionend", handler);
          });
        }
        io.unobserve(el);
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.1 });

    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Stat counters ---------- */
  function initCounters() {
    var nums = $$("[data-count]");
    if (!nums.length) return;
    var fmt = new Intl.NumberFormat("en-IN");

    function run(el) {
      var target = Number(el.dataset.count);
      if (reduceMotion) { el.textContent = fmt.format(target); return; }
      var start = performance.now();
      var dur = 1900;
      (function step(now) {
        var t = clamp((now - start) / dur, 0, 1);
        var eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
        el.textContent = fmt.format(Math.round(target * eased));
        if (t < 1) requestAnimationFrame(step);
      })(start);
    }

    if (!("IntersectionObserver" in window)) { nums.forEach(run); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        run(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.6 });
    nums.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Parallax ---------- */
  function initParallax() {
    var els = $$("[data-speed]");
    if (reduceMotion || !els.length) return;
    var ticking = false;

    function update() {
      var vh = window.innerHeight;
      els.forEach(function (el) {
        var box = el.parentElement.getBoundingClientRect();
        if (box.bottom < -100 || box.top > vh + 100) return;
        var speed = Number(el.dataset.speed) || 0.1;
        var offset = (box.top + box.height / 2 - vh / 2) * -speed;
        var limit = Math.max(0, (el.offsetHeight - box.height) / 2);
        el.style.transform = "translate3d(0," + clamp(offset, -limit, limit).toFixed(1) + "px,0)";
      });
      ticking = false;
    }
    function request() {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    update();
  }

  /* ---------- Opening hours (Asia/Kolkata) ---------- */
  var HOURS = {
    0: [7 * 60, 21 * 60],
    1: [5 * 60, 23 * 60], 2: [5 * 60, 23 * 60], 3: [5 * 60, 23 * 60],
    4: [5 * 60, 23 * 60], 5: [5 * 60, 23 * 60],
    6: [6 * 60, 22 * 60]
  };

  function fmtTime(mins) {
    var h = Math.floor(mins / 60);
    var m = mins % 60;
    var suffix = h >= 12 ? "PM" : "AM";
    var h12 = h % 12 || 12;
    return h12 + ":" + (m < 10 ? "0" : "") + m + " " + suffix;
  }

  function nowInGurugram() {
    try {
      var parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
      }).formatToParts(new Date());
      var get = function (t) { return parts.filter(function (p) { return p.type === t; })[0].value; };
      var days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      return { day: days[get("weekday")], mins: Number(get("hour")) * 60 + Number(get("minute")) };
    } catch (e) {
      var d = new Date();
      return { day: d.getDay(), mins: d.getHours() * 60 + d.getMinutes() };
    }
  }

  function initOpenStatus() {
    var heroStatus = $("#hero-status");
    var pill = $("#open-pill");
    var now = nowInGurugram();
    var today = HOURS[now.day];
    var open = now.mins >= today[0] && now.mins < today[1];
    var text;

    if (open) {
      text = "Open now until " + fmtTime(today[1]);
    } else if (now.mins < today[0]) {
      text = "Closed now. Opens today at " + fmtTime(today[0]);
    } else {
      text = "Closed now. Opens tomorrow at " + fmtTime(HOURS[(now.day + 1) % 7][0]);
    }

    if (heroStatus) {
      heroStatus.textContent = text;
      heroStatus.parentElement.classList.toggle("is-open", open);
    }
    if (pill) {
      pill.textContent = open ? "Open now" : "Closed now";
      pill.classList.toggle("is-open", open);
    }
    $$(".hours [data-days]").forEach(function (row) {
      var days = row.dataset.days.split(",").map(Number);
      row.classList.toggle("is-today", days.indexOf(now.day) !== -1);
    });
  }

  /* ---------- Accordion ---------- */
  function initAccordion() {
    var items = $$(".acc-item");
    items.forEach(function (item) {
      var btn = $(".acc-btn", item);
      btn.addEventListener("click", function () {
        var willOpen = btn.getAttribute("aria-expanded") !== "true";
        items.forEach(function (other) {
          if (other !== item) {
            other.classList.remove("is-open");
            $(".acc-btn", other).setAttribute("aria-expanded", "false");
          }
        });
        item.classList.toggle("is-open", willOpen);
        btn.setAttribute("aria-expanded", String(willOpen));
      });
    });
  }

  /* ---------- Form helpers ---------- */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function phoneDigits(value) {
    var d = String(value).replace(/\D/g, "");
    if (d.length === 12 && d.indexOf("91") === 0) d = d.slice(2);
    if (d.length === 11 && d.charAt(0) === "0") d = d.slice(1);
    return d;
  }

  function setError(input, message) {
    var err = document.getElementById(input.getAttribute("aria-describedby"));
    if (message) {
      input.setAttribute("aria-invalid", "true");
      if (err) err.textContent = message;
    } else {
      input.removeAttribute("aria-invalid");
      if (err) err.textContent = "";
    }
    return !message;
  }

  // rules: { fieldName: function(value) -> error message or "" }
  function validateForm(form, rules) {
    var firstBad = null;
    Object.keys(rules).forEach(function (name) {
      var input = form.elements[name];
      var ok = setError(input, rules[name](input.value.trim()));
      if (!ok && !firstBad) firstBad = input;
    });
    if (firstBad) firstBad.focus();
    return !firstBad;
  }

  function liveValidate(form, rules) {
    Object.keys(rules).forEach(function (name) {
      var input = form.elements[name];
      var evt = input.tagName === "SELECT" ? "change" : "input";
      input.addEventListener(evt, function () {
        if (input.getAttribute("aria-invalid") === "true") setError(input, rules[name](input.value.trim()));
      });
    });
  }

  var rule = {
    name: function (v) { return v.length < 2 ? "Enter your name." : ""; },
    phone: function (v) {
      if (!v) return "Enter your phone number.";
      return /^[6-9]\d{9}$/.test(phoneDigits(v)) ? "" : "Enter a valid 10-digit mobile number.";
    },
    email: function (v) {
      if (!v) return "Enter your email address.";
      return EMAIL_RE.test(v) ? "" : "Enter an email like name@example.com.";
    },
    select: function (msg) { return function (v) { return v ? "" : msg; }; },
    message: function (v) { return v.length < 10 ? "Add a few more details (at least 10 characters)." : ""; }
  };

  function firstName(v) { return v.trim().split(/\s+/)[0]; }
  function escapeHTML(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------- Membership modal ---------- */
  function initModal() {
    var modal = $("#join-modal");
    if (!modal || typeof modal.showModal !== "function") return;

    var form = $("#join-form");
    var formView = $("#modal-form-view");
    var success = $("#modal-success");
    var successText = $("#modal-success-text");
    var title = $("#modal-title");
    var select = $("#j-plan");
    var lastTrigger = null;

    var rules = {
      name: rule.name,
      phone: rule.phone,
      plan: rule.select("Choose a membership option.")
    };
    liveValidate(form, rules);

    function open(plan, trigger) {
      lastTrigger = trigger || null;
      formView.hidden = false;
      success.hidden = true;
      if (plan) select.value = plan;
      title.textContent = plan === "Gym tour" ? "Book your tour." : "Claim your spot.";
      modal.classList.remove("is-closing");
      modal.showModal();
      setTimeout(function () { $("#j-name").focus(); }, 60);
    }

    function close() {
      if (!modal.open || modal.classList.contains("is-closing")) return;
      if (reduceMotion) { finishClose(); return; }
      modal.classList.add("is-closing");
      setTimeout(finishClose, 300);
    }

    function finishClose() {
      modal.classList.remove("is-closing");
      modal.close();
      if (lastTrigger && document.contains(lastTrigger)) lastTrigger.focus();
    }

    document.addEventListener("click", function (e) {
      var trigger = e.target.closest("[data-plan]");
      if (trigger) { open(trigger.dataset.plan, trigger); return; }
      if (e.target.closest("[data-close]")) close();
    });

    // Click on the backdrop (the dialog element itself, outside the panel)
    modal.addEventListener("click", function (e) {
      if (e.target === modal) close();
    });
    modal.addEventListener("cancel", function (e) {
      e.preventDefault();
      close();
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validateForm(form, rules)) return;
      var name = firstName(form.elements.name.value);
      var plan = form.elements.plan.value;
      var what = plan === "Gym tour" ? "a gym tour"
        : plan === "Not sure yet" ? "joining IRON REIGN"
        : "the <strong>" + escapeHTML(plan) + "</strong> plan";
      successText.innerHTML = "Thanks, " + escapeHTML(name) + ". We've noted your interest in " + what +
        ". On a live site, a coach would call you back within a day to set things up.";
      formView.hidden = true;
      success.hidden = false;
      success.focus();
      form.reset();
    });
  }

  /* ---------- Contact form ---------- */
  function initContact() {
    var form = $("#contact-form");
    var success = $("#contact-success");
    if (!form || !success) return;

    var rules = {
      name: rule.name,
      phone: rule.phone,
      email: rule.email,
      subject: rule.select("Choose a subject."),
      message: rule.message
    };
    liveValidate(form, rules);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validateForm(form, rules)) return;
      $("#contact-success-text").textContent = "Thanks, " + firstName(form.elements.name.value) +
        ". This is a demo, so your message wasn't actually sent. On a live site, the team would reply to " +
        form.elements.email.value.trim() + ".";
      form.hidden = true;
      success.hidden = false;
      success.focus();
      form.reset();
    });

    $("#contact-reset").addEventListener("click", function () {
      success.hidden = true;
      form.hidden = false;
      form.elements.name.focus();
    });
  }

  /* ---------- BMI calculator ---------- */
  var BMI_BANDS = [
    { max: 18.5, lo: 15, name: "Underweight", note: "Below the standard healthy range for adults." },
    { max: 25, lo: 18.5, name: "Healthy weight", note: "Within the standard healthy range for adults." },
    { max: 30, lo: 25, name: "Overweight", note: "Above the standard healthy range for adults." },
    { max: Infinity, lo: 30, name: "Obesity range", note: "In the obesity range of the standard adult categories." }
  ];

  function initBMI() {
    var form = $("#bmi-form");
    if (!form) return;
    var card = $(".bmi-card");
    var valueEl = $("#bmi-value");
    var catEl = $("#bmi-cat");
    var noteEl = $("#bmi-note");
    var marker = $("#bmi-marker");
    var segs = $$(".bmi-track .seg");
    var current = 0;

    var rules = {
      height: function (v) {
        var n = Number(v);
        if (!v) return "Enter your height.";
        return n >= 100 && n <= 250 ? "" : "Use a height between 100 and 250 cm.";
      },
      weight: function (v) {
        var n = Number(v);
        if (!v) return "Enter your weight.";
        return n >= 25 && n <= 300 ? "" : "Use a weight between 25 and 300 kg.";
      }
    };
    liveValidate(form, rules);

    function position(bmi) {
      // Each category gets an equal quarter of the track.
      for (var i = 0; i < BMI_BANDS.length; i++) {
        var b = BMI_BANDS[i];
        if (bmi < b.max) {
          var hi = b.max === Infinity ? 40 : b.max;
          var within = clamp((bmi - b.lo) / (hi - b.lo), 0, 1);
          return { index: i, pct: (i + within) * 25 };
        }
      }
      return { index: 3, pct: 100 };
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validateForm(form, rules)) return;
      var h = Number(form.elements.height.value) / 100;
      var w = Number(form.elements.weight.value);
      var bmi = Math.round((w / (h * h)) * 10) / 10;
      var pos = position(bmi);
      var band = BMI_BANDS[pos.index];

      card.classList.add("has-result");
      catEl.textContent = band.name;
      noteEl.textContent = band.note + " BMI is a screening measure only, not a diagnosis.";
      marker.style.left = clamp(pos.pct, 1, 99) + "%";
      segs.forEach(function (s, i) { s.classList.toggle("is-active", i === pos.index); });

      var from = current;
      current = bmi;
      if (reduceMotion) { valueEl.textContent = bmi.toFixed(1); return; }
      var start = performance.now();
      (function step(now) {
        var t = clamp((now - start) / 900, 0, 1);
        var eased = 1 - Math.pow(1 - t, 3);
        valueEl.textContent = (from + (bmi - from) * eased).toFixed(1);
        if (t < 1) requestAnimationFrame(step);
      })(start);
    });
  }

  /* ---------- Journey timeline ---------- */
  function initTimeline() {
    var list = $("#timeline");
    var fill = $("#timeline-fill");
    if (!list || !fill) return;
    var steps = $$(".step", list);
    var ticking = false;

    function update() {
      var vh = window.innerHeight;
      var line = vh * 0.62;
      var box = list.getBoundingClientRect();
      var progress = clamp((line - box.top) / box.height, 0, 1);
      fill.style.setProperty("--progress", reduceMotion ? 1 : progress.toFixed(3));
      steps.forEach(function (step) {
        var top = step.getBoundingClientRect().top;
        step.classList.toggle("is-active", reduceMotion || top + 40 < line);
      });
      ticking = false;
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* ---------- Footer wordmark fill ---------- */
  function initFooterWord() {
    var word = $(".footer-word");
    if (!word) return;
    if (reduceMotion || !("IntersectionObserver" in window)) { word.classList.add("is-visible"); return; }
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { word.classList.add("is-visible"); io.disconnect(); }
    }, { threshold: 0.4 });
    io.observe(word);
  }

  /* ---------- Boot ---------- */
  initLoader();
  initHeader();
  initNavSpy();
  initReveals();
  initCounters();
  initParallax();
  initOpenStatus();
  initAccordion();
  initModal();
  initContact();
  initBMI();
  initTimeline();
  initFooterWord();

  var year = $("#year");
  if (year) year.textContent = new Date().getFullYear();
})();
