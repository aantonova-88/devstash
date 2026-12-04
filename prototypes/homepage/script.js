// DevStash homepage prototype — no dependencies.
(function () {
  "use strict";

  // Lets CSS hide reveal targets only when the script that reveals them is running.
  document.documentElement.classList.add("js");

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  initNav();
  initReveal();
  initPricingToggle();
  initChaos();
  setYear();

  function initNav() {
    const nav = document.getElementById("nav");
    if (!nav) return;
    const update = () => nav.classList.toggle("is-scrolled", window.scrollY > 16);
    update();
    window.addEventListener("scroll", update, { passive: true });
  }

  function initReveal() {
    const targets = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );
    targets.forEach((el) => observer.observe(el));
  }

  function initPricingToggle() {
    const toggle = document.getElementById("billing-switch");
    if (!toggle) return;
    const amount = document.getElementById("pro-amount");
    const period = document.getElementById("pro-period");
    const note = document.getElementById("pro-note");
    const monthly = document.getElementById("label-monthly");
    const yearly = document.getElementById("label-yearly");

    const render = (isYearly) => {
      toggle.setAttribute("aria-checked", String(isYearly));
      amount.textContent = isYearly ? "$72" : "$8";
      period.textContent = isYearly ? "/year" : "/month";
      note.textContent = isYearly ? "Billed yearly — $6/month" : "Billed monthly";
      monthly.classList.toggle("is-active", !isYearly);
      yearly.classList.toggle("is-active", isYearly);
    };

    toggle.addEventListener("click", () => {
      render(toggle.getAttribute("aria-checked") !== "true");
    });
    monthly.addEventListener("click", () => render(false));
    yearly.addEventListener("click", () => render(true));
  }

  function setYear() {
    const year = document.getElementById("year");
    if (year) year.textContent = String(new Date().getFullYear());
  }

  // ---------- Chaos icons: drift, bounce off walls, pulse, flee the cursor ----------

  function initChaos() {
    const box = document.getElementById("chaos");
    if (!box) return;
    const els = Array.from(box.querySelectorAll(".chaos-icon"));

    const REPEL_RADIUS = 110;
    const REPEL_FORCE = 0.9;
    const MAX_SPEED = 3.2;
    const BASE_SPEED = 0.6;
    const FRICTION = 0.97;
    const SEPARATION = 70;

    let width = box.clientWidth;
    let height = box.clientHeight;
    const mouse = { x: 0, y: 0, active: false };

    const icons = els.map((el, i) => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const angle = Math.random() * Math.PI * 2;
      // Spread starting positions over a loose grid so icons don't start stacked.
      const cols = 4;
      const cellW = width / cols;
      const cellH = height / Math.ceil(els.length / cols);
      return {
        el,
        w,
        h,
        x: (i % cols) * cellW + Math.random() * Math.max(0, cellW - w),
        y: Math.floor(i / cols) * cellH + Math.random() * Math.max(0, cellH - h),
        vx: Math.cos(angle) * BASE_SPEED,
        vy: Math.sin(angle) * BASE_SPEED,
        rot: Math.random() * 30 - 15,
        spin: (Math.random() - 0.5) * 0.4,
        phase: Math.random() * Math.PI * 2,
      };
    });

    const place = (icon, scale) => {
      icon.el.style.transform =
        `translate(${icon.x}px, ${icon.y}px) rotate(${icon.rot}deg) scale(${scale})`;
    };

    if (reduceMotion) {
      icons.forEach((icon) => place(icon, 1));
      return;
    }

    box.addEventListener("pointermove", (e) => {
      const rect = box.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = true;
    });
    box.addEventListener("pointerleave", () => {
      mouse.active = false;
    });

    window.addEventListener("resize", () => {
      width = box.clientWidth;
      height = box.clientHeight;
    });

    // Only animate while the box is on screen.
    let visible = true;
    let frame = 0;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !frame) frame = requestAnimationFrame(tick);
      }).observe(box);
    }

    function tick(time) {
      frame = 0;
      if (!visible) return;

      separate();

      for (const icon of icons) {
        if (mouse.active) {
          const dx = icon.x + icon.w / 2 - mouse.x;
          const dy = icon.y + icon.h / 2 - mouse.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < REPEL_RADIUS) {
            const push = ((REPEL_RADIUS - dist) / REPEL_RADIUS) * REPEL_FORCE;
            icon.vx += (dx / dist) * push;
            icon.vy += (dy / dist) * push;
          }
        }

        // Slow down after a push, but never below a gentle drift.
        const speed = Math.hypot(icon.vx, icon.vy) || 1;
        if (speed > BASE_SPEED) {
          icon.vx *= FRICTION;
          icon.vy *= FRICTION;
        }
        if (speed > MAX_SPEED) {
          icon.vx = (icon.vx / speed) * MAX_SPEED;
          icon.vy = (icon.vy / speed) * MAX_SPEED;
        }

        icon.x += icon.vx;
        icon.y += icon.vy;

        const maxX = width - icon.w;
        const maxY = height - icon.h;
        if (icon.x < 0) {
          icon.x = 0;
          icon.vx = Math.abs(icon.vx);
        } else if (icon.x > maxX) {
          icon.x = maxX;
          icon.vx = -Math.abs(icon.vx);
        }
        if (icon.y < 0) {
          icon.y = 0;
          icon.vy = Math.abs(icon.vy);
        } else if (icon.y > maxY) {
          icon.y = maxY;
          icon.vy = -Math.abs(icon.vy);
        }

        icon.rot += icon.spin;
        if (icon.rot > 18 || icon.rot < -18) icon.spin *= -1;

        const scale = 1 + Math.sin(time / 900 + icon.phase) * 0.06;
        place(icon, scale);
      }

      frame = requestAnimationFrame(tick);
    }

    // Gently push overlapping icons apart so labels stay readable.
    function separate() {
      for (let i = 0; i < icons.length; i++) {
        for (let j = i + 1; j < icons.length; j++) {
          const a = icons[i];
          const b = icons[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist >= SEPARATION) continue;
          const push = ((SEPARATION - dist) / SEPARATION) * 0.08;
          const nx = dx / dist;
          const ny = dy / dist;
          a.vx -= nx * push;
          a.vy -= ny * push;
          b.vx += nx * push;
          b.vy += ny * push;
        }
      }
    }

    frame = requestAnimationFrame(tick);
  }
})();
