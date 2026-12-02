// Put the current year in the footer
document.getElementById("year").textContent = new Date().getFullYear();

// Turn on scroll-reveal styles only when JavaScript is running
document.documentElement.classList.add("js");

// Nav: add a soft shadow once the page scrolls
const nav = document.querySelector("nav");
window.addEventListener("scroll", () => {
  nav.classList.toggle("scrolled", window.scrollY > 12);
}, { passive: true });

// Highlight the nav link for the section that is on screen
const navLinks = document.querySelectorAll("nav .links a");

const sectionObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;

    navLinks.forEach(link => {
      const isActive = link.getAttribute("href") === "#" + entry.target.id;
      link.classList.toggle("active", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  });
}, { rootMargin: "-45% 0px -50% 0px" });

document.querySelectorAll("section[id]").forEach(section => sectionObserver.observe(section));

// Fade content blocks in once, as they scroll into view
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add("in");
    revealObserver.unobserve(entry.target);
  });
}, { threshold: 0.15 });

document.querySelectorAll(".reveal").forEach(el => revealObserver.observe(el));


// Scroll-driven word layouts: the words glide from one layout to the next as the page scrolls.
(() => {
  const section = document.querySelector(".scroll-words");
  if (!section) return;

  const stage = section.querySelector(".sw-stage");
  const field = section.querySelector(".sw-field");
  const step = section.querySelector(".sw-step");
  const words = [...field.querySelectorAll(".sw-word")];
  const N = words.length;
  const names = ["scatter", "grid", "wave", "orbit"];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let W = 0, H = 0, sizes = [];

  // Stable pseudo-random value per word, so the scatter looks the same on every visit
  const rnd = (i, k) => {
    const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  // Each layout returns the target centre {x, y, r} for word i: x and y in px, r in degrees
  const layouts = [
    // 1. Scatter
    i => ({
      x: W * (0.1 + rnd(i, 1) * 0.75),
      y: H * (0.08 + rnd(i, 2) * 0.84),
      r: (rnd(i, 3) - 0.5) * 36
    }),
    // 2. Grid (two columns on small screens, four on larger ones)
    i => {
      const cols = W < 600 ? 2 : 4;
      const rows = Math.ceil(N / cols);
      const pad = cols === 2 ? 0.22 : 0.12;
      const col = i % cols;
      const row = Math.floor(i / cols);
      return {
        x: W * (pad + col * ((1 - 2 * pad) / (cols - 1))),
        y: H * (0.12 + row * (0.76 / Math.max(rows - 1, 1))),
        r: 0
      };
    },
    // 3. Wave
    i => {
      const t = i / (N - 1);
      return {
        x: W * (0.1 + t * 0.8),
        y: H * (0.5 + Math.sin(t * Math.PI * 2) * 0.25),
        r: Math.cos(t * Math.PI * 2) * 12
      };
    },
    // 4. Orbit
    i => {
      const a = (i / N) * Math.PI * 2 - Math.PI / 2;
      return {
        x: W / 2 + Math.cos(a) * W * 0.36,
        y: H / 2 + Math.sin(a) * H * 0.36,
        r: Math.sin(a) * 15
      };
    }
  ];

  // Measure the field and every word (run on load, on resize, and once fonts are ready)
  function measure() {
    const box = field.getBoundingClientRect();
    W = box.width;
    H = box.height;
    sizes = words.map(el => ({ w: el.offsetWidth, h: el.offsetHeight }));
  }

  // p runs from 0 (scatter) to 1 (orbit). Each word sits between two neighbouring layouts.
  function render(p) {
    const seg = p * (layouts.length - 1);
    const idx = Math.min(layouts.length - 2, Math.floor(seg));
    const t = seg - idx;
    const e = t * t * (3 - 2 * t); // ease in and out
    const from = layouts[idx];
    const to = layouts[idx + 1];

    words.forEach((el, i) => {
      const a = from(i);
      const b = to(i);
      const x = a.x + (b.x - a.x) * e;
      const y = a.y + (b.y - a.y) * e;
      const r = a.r + (b.r - a.r) * e;
      el.style.transform = `translate(${x - sizes[i].w / 2}px, ${y - sizes[i].h / 2}px) rotate(${r}deg)`;
    });

    step.textContent = names[Math.round(seg)];
  }

  // How far the section has scrolled through the sticky stage, from 0 to 1
  function progress() {
    const range = section.offsetHeight - stage.offsetHeight;
    const top = section.getBoundingClientRect().top;
    return Math.min(1, Math.max(0, -top / range));
  }

  let queued = false;
  function onScroll() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      render(progress());
      queued = false;
    });
  }

  function refresh() {
    measure();
    render(reduceMotion ? 1 / 3 : progress());
  }

  refresh();
  if (document.fonts) document.fonts.ready.then(refresh);
  window.addEventListener("resize", refresh);
  if (!reduceMotion) window.addEventListener("scroll", onScroll, { passive: true });
})();
