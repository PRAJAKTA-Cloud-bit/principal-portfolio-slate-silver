// Shared interactions for every page
document.addEventListener("DOMContentLoaded", () => {
  const year = document.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();

  // Active navigation state stays accurate on every page.
  const currentFile = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
  document.querySelectorAll(".nav-links a[href]").forEach(link => {
    const target = (link.getAttribute("href") || "").split("#")[0].toLowerCase();
    const active = target === currentFile || (currentFile === "" && target === "index.html");
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });

  // Reading progress and back-to-top controls are injected consistently on all pages.
  const progress = document.createElement("div");
  progress.className = "reading-progress";
  progress.setAttribute("role", "progressbar");
  progress.setAttribute("aria-label", "Page reading progress");
  progress.setAttribute("aria-valuemin", "0");
  progress.setAttribute("aria-valuemax", "100");
  progress.setAttribute("aria-valuenow", "0");
  progress.innerHTML = '<span></span>';
  document.body.appendChild(progress);

  const topButton = document.createElement("button");
  topButton.className = "back-to-top";
  topButton.type = "button";
  topButton.setAttribute("aria-label", "Back to top");
  topButton.title = "Back to top";
  topButton.innerHTML = "↑";
  document.body.appendChild(topButton);
  topButton.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  const updateScrollUI = () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const percent = scrollable > 0 ? Math.min(100, Math.max(0, (window.scrollY / scrollable) * 100)) : 0;
    progress.firstElementChild.style.width = `${percent}%`;
    progress.setAttribute("aria-valuenow", String(Math.round(percent)));
    topButton.classList.toggle("is-visible", window.scrollY > 420);
  };
  window.addEventListener("scroll", updateScrollUI, { passive: true });
  window.addEventListener("resize", updateScrollUI);
  updateScrollUI();

  const toggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav-links");
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(isOpen));
      toggle.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
    });
    nav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
      nav.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    }));
  }

  // Count-up effect only runs for verified numeric values marked with data-count.
  // Placeholder labels such as XX+ and XXXX+ are deliberately not animated.
  const countTargets = document.querySelectorAll("[data-count]");
  const countObserver = "IntersectionObserver" in window ? new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const element = entry.target;
      const end = Number(element.dataset.count);
      if (!Number.isFinite(end) || end < 0) { countObserver.unobserve(element); return; }
      const suffix = element.dataset.suffix || "";
      const startTime = performance.now();
      const duration = 1000;
      const tick = now => {
        const progressValue = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - progressValue, 3);
        element.textContent = `${Math.round(end * eased).toLocaleString()}${suffix}`;
        if (progressValue < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      countObserver.unobserve(element);
    });
  }, { threshold: 0.55 }) : null;
  countTargets.forEach(element => countObserver ? countObserver.observe(element) : (element.textContent = `${Number(element.dataset.count).toLocaleString()}${element.dataset.suffix || ""}`));

  const revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach(item => observer.observe(item));
  } else {
    revealItems.forEach(item => item.classList.add("is-visible"));
  }

  const form = document.getElementById("contactForm");
  if (form) {
    form.addEventListener("submit", event => {
      event.preventDefault();
      const data = new FormData(form);
      const name = String(data.get("name") || "").trim();
      const email = String(data.get("email") || "").trim();
      const topic = String(data.get("topic") || "").trim();
      const message = String(data.get("message") || "").trim();
      // Replace this address with the school's approved official email before publishing.
      const recipient = "replace-with-official-school-email@example.com";
      const subject = encodeURIComponent(`Portfolio enquiry: ${topic}`);
      const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\nTopic: ${topic}\n\n${message}`);
      const note = document.getElementById("formNote");
      if (recipient.includes("replace-with")) {
        note.textContent = "Demo only: the form is validated. Add the school's approved email in script.js to enable email preparation.";
        return;
      }
      note.textContent = "Opening your email application…";
      window.location.href = `mailto:${recipient}?subject=${subject}&body=${body}`;
    });
  }

  // Gallery category filters
  const galleryItems = Array.from(document.querySelectorAll(".gallery-item[data-category]"));
  const filterButtons = document.querySelectorAll(".gallery-filter[data-filter]");
  filterButtons.forEach(button => button.addEventListener("click", () => {
    const filter = button.dataset.filter;
    filterButtons.forEach(item => {
      const active = item === button;
      item.classList.toggle("active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    galleryItems.forEach(item => {
      const show = filter === "all" || item.dataset.category === filter;
      item.hidden = !show;
      if (show) item.classList.add("is-visible");
    });
  }));

  // Accessible image lightbox: click a photo, use arrows or keyboard, close with Escape.
  const lightbox = document.getElementById("galleryLightbox");
  if (lightbox && galleryItems.length) {
    const image = lightbox.querySelector(".lightbox-image");
    const caption = lightbox.querySelector(".lightbox-caption");
    const closeButton = lightbox.querySelector(".lightbox-close");
    const previousButton = lightbox.querySelector(".lightbox-prev");
    const nextButton = lightbox.querySelector(".lightbox-next");
    let currentIndex = 0;
    let touchStartX = null;
    const visibleItems = () => galleryItems.filter(item => !item.hidden);
    const openAt = item => {
      const items = visibleItems();
      currentIndex = Math.max(0, items.indexOf(item));
      const img = item.querySelector("img");
      const title = item.querySelector("figcaption b");
      image.src = img.currentSrc || img.src;
      image.alt = img.alt || (title ? title.textContent : "School gallery photo");
      caption.textContent = title ? title.textContent : image.alt;
      if (typeof lightbox.showModal === "function") lightbox.showModal();
      else lightbox.setAttribute("open", "");
      closeButton.focus();
    };
    const move = direction => {
      const items = visibleItems();
      if (!items.length) return;
      currentIndex = (currentIndex + direction + items.length) % items.length;
      const img = items[currentIndex].querySelector("img");
      const title = items[currentIndex].querySelector("figcaption b");
      image.src = img.currentSrc || img.src;
      image.alt = img.alt || (title ? title.textContent : "School gallery photo");
      caption.textContent = title ? title.textContent : image.alt;
    };
    galleryItems.forEach(item => {
      item.addEventListener("click", () => openAt(item));
      item.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openAt(item); }
      });
    });
    closeButton.addEventListener("click", () => lightbox.close ? lightbox.close() : lightbox.removeAttribute("open"));
    previousButton.addEventListener("click", () => move(-1));
    nextButton.addEventListener("click", () => move(1));
    lightbox.addEventListener("click", event => { if (event.target === lightbox) lightbox.close ? lightbox.close() : lightbox.removeAttribute("open"); });
    lightbox.addEventListener("keydown", event => {
      if (event.key === "ArrowLeft") move(-1);
      if (event.key === "ArrowRight") move(1);
    });
    lightbox.addEventListener("touchstart", event => {
      touchStartX = event.changedTouches[0]?.clientX ?? null;
    }, { passive: true });
    lightbox.addEventListener("touchend", event => {
      if (touchStartX === null) return;
      const deltaX = (event.changedTouches[0]?.clientX ?? touchStartX) - touchStartX;
      if (Math.abs(deltaX) > 45) move(deltaX < 0 ? 1 : -1);
      touchStartX = null;
    }, { passive: true });
  }

});