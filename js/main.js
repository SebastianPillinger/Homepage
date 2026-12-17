/* ==========================================================================
   Sebastian Pillinger · Hochzeitsfotografie – main.js
   Kein Framework, keine Cookies, kein Tracking.
   ========================================================================== */

/* --------------------------------------------------------------------------
   FORMULAR-VERSAND – HIER EINSTELLEN
   - Leer lassen ("")  -> Netlify Forms (Seite muss auf Netlify liegen).
   - Formspree-URL eintragen, z. B. "https://formspree.io/f/abcdwxyz"
     -> Versand über Formspree (funktioniert bei jedem Hoster).
   -------------------------------------------------------------------------- */
const FORM_ENDPOINT = "";

const CONTACT_EMAIL = "foto@sebastian-pillinger.at";

document.documentElement.classList.add("js");

/* ---------- Jahr im Footer ---------- */
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* ---------- Header: Hintergrund beim Scrollen + mobiles Menü ---------- */
const header = document.querySelector(".site-header");
const navToggle = document.querySelector(".nav-toggle");
const nav = document.getElementById("site-nav");
const stickyCta = document.querySelector(".sticky-cta");
const inquiry = document.getElementById("anfrage");

function onScroll() {
  const y = window.scrollY;
  header?.classList.toggle("is-scrolled", y > 40);

  if (stickyCta && inquiry) {
    // Sticky-Button erst nach dem Hero zeigen und ausblenden, sobald das Formular sichtbar ist
    const formTop = inquiry.getBoundingClientRect().top;
    const show = y > window.innerHeight * 0.8 && formTop > window.innerHeight * 0.6;
    stickyCta.classList.toggle("is-visible", show);
  }
}
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

function closeMenu() {
  nav?.classList.remove("is-open");
  header?.classList.remove("menu-open");
  navToggle?.setAttribute("aria-expanded", "false");
  navToggle?.querySelector(".visually-hidden")?.replaceChildren("Menü öffnen");
}

navToggle?.addEventListener("click", () => {
  const open = navToggle.getAttribute("aria-expanded") !== "true";
  nav.classList.toggle("is-open", open);
  header.classList.toggle("menu-open", open);
  navToggle.setAttribute("aria-expanded", String(open));
  navToggle.querySelector(".visually-hidden").textContent = open ? "Menü schließen" : "Menü öffnen";
});
nav?.addEventListener("click", (e) => { if (e.target.closest("a")) closeMenu(); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav?.classList.contains("is-open")) { closeMenu(); navToggle.focus(); }
});

/* ---------- Einblenden beim Scrollen ---------- */
const revealEls = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); io.unobserve(entry.target); }
    });
  }, { rootMargin: "0px 0px -10% 0px" });
  revealEls.forEach((el) => io.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add("is-visible"));
}

/* ---------- Galerie-Lightbox ---------- */
const lightbox = document.getElementById("lightbox");
const lbImg = document.getElementById("lightbox-img");
const items = [...document.querySelectorAll(".gallery-item")];
let current = 0;
let lastFocus = null;

function showImage(i) {
  current = (i + items.length) % items.length;
  const img = items[current].querySelector("img");
  lbImg.src = items[current].dataset.full || img.src;
  lbImg.alt = img.alt;
}

if (lightbox && typeof lightbox.showModal === "function") {
  items.forEach((btn, i) => btn.addEventListener("click", () => {
    lastFocus = btn;
    showImage(i);
    lightbox.showModal();
  }));
  lightbox.querySelector(".lightbox-close").addEventListener("click", () => lightbox.close());
  lightbox.querySelector(".prev").addEventListener("click", () => showImage(current - 1));
  lightbox.querySelector(".next").addEventListener("click", () => showImage(current + 1));
  lightbox.addEventListener("click", (e) => { if (e.target === lightbox) lightbox.close(); });
  lightbox.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") showImage(current - 1);
    if (e.key === "ArrowRight") showImage(current + 1);
  });
  lightbox.addEventListener("close", () => lastFocus?.focus());

  // Wischen auf dem Handy
  let startX = null;
  lightbox.addEventListener("touchstart", (e) => { startX = e.touches[0].clientX; }, { passive: true });
  lightbox.addEventListener("touchend", (e) => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) showImage(current + (dx < 0 ? 1 : -1));
    startX = null;
  });
} else {
  // Sehr alte Browser: Bild einfach in neuem Tab öffnen
  items.forEach((btn) => btn.addEventListener("click", () => window.open(btn.dataset.full, "_blank", "noopener")));
}

/* ---------- Anfrage: mehrstufiges Formular ---------- */
const form = document.getElementById("inquiry-form");

if (form) {
  const panels = [...form.querySelectorAll(".step-panel")];
  const total = panels.length;
  const backBtn = form.querySelector(".wizard-back");
  const nextBtn = form.querySelector(".wizard-next");
  const fill = document.getElementById("wizard-fill");
  const currentEl = document.getElementById("wizard-current");
  const live = document.getElementById("wizard-live");
  const statusEl = document.getElementById("form-status");
  const submitBtn = form.querySelector('button[type="submit"]');
  const dateInput = document.getElementById("f-date");
  let step = 1;

  form.classList.add("is-wizard");

  // Datum darf nicht in der Vergangenheit liegen
  const today = new Date();
  dateInput.min = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  function goTo(n, focus = true) {
    step = Math.max(1, Math.min(total, n));
    panels.forEach((p) => p.classList.toggle("is-active", Number(p.dataset.step) === step));
    currentEl.textContent = step;
    fill.style.width = `${(step / total) * 100}%`;
    backBtn.hidden = step === 1;
    // "Weiter" nur bei optionalem Schritt (Quelle) oder wenn schon etwas gewählt ist
    const panel = panels[step - 1];
    const radios = panel.querySelectorAll('input[type="radio"]');
    const chosen = [...radios].some((r) => r.checked);
    nextBtn.hidden = step === total || !(chosen || !radios[0]?.required);
    nextBtn.textContent = chosen || step === total ? "Weiter" : "Überspringen";
    live.textContent = `Schritt ${step} von ${total}: ${panel.querySelector("legend").textContent}`;
    if (step === 4) suggestPackage();
    if (focus) {
      const legend = panel.querySelector("legend");
      legend.focus({ preventScroll: true });
      const top = form.getBoundingClientRect().top + window.scrollY - 90;
      if (form.getBoundingClientRect().top < 70) window.scrollTo({ top, behavior: "smooth" });
    }
  }

  // Empfehlung im Paket-Schritt passend zum gewählten Umfang
  function suggestPackage() {
    const umfang = form.querySelector('input[name="umfang"]:checked');
    const suggest = umfang?.dataset.suggest;
    form.querySelectorAll("[data-pkg]").forEach((t) => t.classList.toggle("is-suggested", t.dataset.pkg === suggest));
    if (suggest && !form.querySelector('input[name="paket"]:checked')) {
      // nichts vorwählen, nur hervorheben
    }
  }

  // Antippen = weiter (kurze Pause, damit man die Auswahl sieht)
  panels.forEach((panel) => {
    panel.querySelectorAll('input[type="radio"]').forEach((radio) => {
      radio.addEventListener("click", () => {
        const n = Number(panel.dataset.step);
        setTimeout(() => { if (step === n) goTo(n + 1); }, 220);
      });
    });
  });

  backBtn.addEventListener("click", () => goTo(step - 1));
  nextBtn.addEventListener("click", () => goTo(step + 1));

  // Paket-Buttons auf der Seite wählen das Paket vor
  document.querySelectorAll("[data-package]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const r = form.querySelector(`input[name="paket"][value="${btn.dataset.package}"]`);
      if (r) r.checked = true;
    });
  });

  goTo(1, false);

  const rules = {
    namen: (v) => v.trim().length >= 2 || "Bitte gebt eure Namen an.",
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || "Bitte gebt eine gültige E-Mail-Adresse an, damit ich euch antworten kann.",
    telefon: (v) => !v.trim() || /^[+\d][\d\s/()-]{5,}$/.test(v.trim()) || "Diese Nummer sieht nicht vollständig aus.",
    datum: (v) => !v || v >= dateInput.min || "Das Datum liegt in der Vergangenheit.",
  };

  function setError(input, msg) {
    const errEl = document.getElementById(input.getAttribute("aria-describedby"));
    input.setAttribute("aria-invalid", msg ? "true" : "false");
    if (errEl) errEl.textContent = msg || "";
  }

  function validateField(input) {
    const result = rules[input.name](input.value);
    setError(input, result === true ? "" : result);
    return result === true;
  }

  Object.keys(rules).forEach((name) => {
    const input = form.elements[name];
    input.addEventListener("blur", () => { if (input.value) validateField(input); });
    input.addEventListener("input", () => { if (input.getAttribute("aria-invalid") === "true") validateField(input); });
  });

  function showStatus(type, html) {
    statusEl.className = `form-status is-${type}`;
    statusEl.innerHTML = html;
    statusEl.focus();
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (step !== total) { goTo(total); return; }

    // Spam-Falle ausgefüllt? Dann still "erfolgreich" tun.
    if (form.elements.firma.value) { form.reset(); goTo(1); return; }

    const invalid = Object.keys(rules).map((n) => form.elements[n]).filter((input) => !validateField(input));
    if (invalid.length) {
      if (invalid[0].closest("details")) invalid[0].closest("details").open = true;
      invalid[0].focus();
      return;
    }

    submitBtn.disabled = true;
    const originalLabel = submitBtn.textContent;
    submitBtn.textContent = "Wird gesendet …";
    statusEl.className = "form-status";
    statusEl.textContent = "";

    const data = new FormData(form);
    try {
      let response;
      if (FORM_ENDPOINT) {
        data.delete("form-name");
        data.set("_subject", `Hochzeitsanfrage: ${data.get("namen")} (${data.get("datum") || data.get("jahr")})`);
        data.set("_replyto", data.get("email"));
        response = await fetch(FORM_ENDPOINT, { method: "POST", body: data, headers: { Accept: "application/json" } });
      } else {
        response = await fetch("/", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams(data).toString(),
        });
      }
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      // Für die persönliche Danke-Seite (bleibt nur in diesem Browser-Tab)
      try {
        sessionStorage.setItem("anfrage", JSON.stringify({
          namen: data.get("namen"), jahr: data.get("jahr"), datum: data.get("datum"),
          region: data.get("region"), paket: data.get("paket"),
        }));
      } catch (_) { /* privater Modus: dann eben ohne Personalisierung */ }
      window.location.href = "danke.html";
    } catch (err) {
      const subject = encodeURIComponent("Hochzeitsanfrage");
      const body = encodeURIComponent(
        `Namen: ${data.get("namen")}\nWann: ${data.get("datum") || data.get("jahr")}\nWo: ${data.get("region")} ${data.get("location") || ""}\nUmfang: ${data.get("umfang")}\nPaket: ${data.get("paket")}\n\n${data.get("nachricht") || ""}`);
      showStatus("error",
        "<strong>Das hat leider nicht geklappt.</strong>" +
        `Bitte schreibt mir direkt an <a href="mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}">${CONTACT_EMAIL}</a>,` +
        " eure Angaben sind dort schon eingetragen.");
      submitBtn.disabled = false;
      submitBtn.textContent = originalLabel;
    }
  });
}

/* ---------- Persönliche Danke-Seite ---------- */
const thanks = document.getElementById("thanks-title");
if (thanks) {
  let a = null;
  try { a = JSON.parse(sessionStorage.getItem("anfrage") || "null"); } catch (_) { /* egal */ }
  if (a) {
    const first = String(a.namen || "").split(/[&,+]| und /).map((s) => s.trim()).filter(Boolean);
    const names = first.length > 1 ? `${first[0]} & ${first[1]}` : first[0];
    if (names) thanks.textContent = `Danke, ${names}!`;
    const lead = document.getElementById("thanks-lead");
    if (lead && a.datum) {
      const when = new Date(a.datum + "T12:00:00").toLocaleDateString("de-AT", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
      lead.textContent = `Ich schaue gleich in meinen Kalender, ob ich am ${when} für euch frei bin, und melde mich innerhalb von 24 Stunden.`;
    }
  }
}
