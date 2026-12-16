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

/* ---------- Paket-Buttons füllen das Formular vor ---------- */
const packageSelect = document.getElementById("f-package");
document.querySelectorAll("[data-package]").forEach((btn) => {
  btn.addEventListener("click", () => { if (packageSelect) packageSelect.value = btn.dataset.package; });
});

/* ---------- Anfrageformular: Validierung & Versand ---------- */
const form = document.getElementById("inquiry-form");

if (form) {
  const statusEl = document.getElementById("form-status");
  const submitBtn = form.querySelector('button[type="submit"]');
  const dateInput = document.getElementById("f-date");
  const dateOpen = document.getElementById("f-date-open");

  // Datum darf nicht in der Vergangenheit liegen
  const today = new Date();
  dateInput.min = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  dateOpen.addEventListener("change", () => {
    dateInput.disabled = dateOpen.checked;
    dateInput.required = !dateOpen.checked;
    if (dateOpen.checked) { dateInput.value = ""; setError(dateInput, ""); }
  });

  const rules = {
    namen: (v) => v.trim().length >= 2 || "Bitte gebt eure Namen an.",
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || "Bitte gebt eine gültige E-Mail-Adresse an, damit ich euch antworten kann.",
    telefon: (v) => !v.trim() || /^[+\d][\d\s/()-]{5,}$/.test(v.trim()) || "Diese Telefonnummer sieht nicht vollständig aus.",
    datum: (v) => {
      if (dateOpen.checked) return true;
      if (!v) return "Bitte wählt euer Hochzeitsdatum oder hakt „Datum steht noch nicht fest“ an.";
      return v >= dateInput.min || "Das Datum liegt in der Vergangenheit.";
    },
  };

  function setError(input, msg) {
    const errEl = document.getElementById(input.getAttribute("aria-describedby"));
    input.setAttribute("aria-invalid", msg ? "true" : "false");
    if (errEl) errEl.textContent = msg || "";
  }

  function validateField(input) {
    const rule = rules[input.name];
    if (!rule) return true;
    const result = rule(input.value);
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

    // Spam-Falle ausgefüllt? Dann still "erfolgreich" tun.
    if (form.elements.firma.value) { form.reset(); return; }

    const invalid = Object.keys(rules).map((n) => form.elements[n]).filter((input) => !validateField(input));
    if (invalid.length) {
      invalid[0].focus();
      showStatus("error", "<strong>Fast geschafft.</strong> Bitte prüft die markierten Felder.");
      return;
    }

    submitBtn.disabled = true;
    const originalLabel = submitBtn.textContent;
    submitBtn.textContent = "Wird gesendet …";
    statusEl.className = "form-status";
    statusEl.textContent = "";

    const data = new FormData(form);
    if (dateOpen.checked) data.set("datum", "noch offen");

    try {
      let response;
      if (FORM_ENDPOINT) {
        // Formspree
        data.delete("form-name");
        data.set("_subject", `Hochzeitsanfrage: ${data.get("namen")} (${data.get("datum")})`);
        data.set("_replyto", data.get("email"));
        response = await fetch(FORM_ENDPOINT, { method: "POST", body: data, headers: { Accept: "application/json" } });
      } else {
        // Netlify Forms
        response = await fetch("/", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams(data).toString(),
        });
      }
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const firstName = String(data.get("namen")).split(/[&,]| und /)[0].trim();
      form.reset();
      dateInput.disabled = false;
      dateInput.required = true;
      showStatus("success",
        `<strong>Danke${firstName ? ", " + escapeHtml(firstName) : ""}! Eure Anfrage ist angekommen.</strong>` +
        "Ich melde mich innerhalb von 24 Stunden bei euch. Schaut sicherheitshalber auch im Spam-Ordner nach.");
    } catch (err) {
      const subject = encodeURIComponent("Hochzeitsanfrage");
      const body = encodeURIComponent(
        `Namen: ${data.get("namen")}\nDatum: ${data.get("datum")}\nLocation: ${data.get("location")}\nPaket: ${data.get("paket")}\n\n${data.get("nachricht")}`);
      showStatus("error",
        "<strong>Das hat leider nicht geklappt.</strong>" +
        `Bitte schreibt mir direkt an <a href="mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}">${CONTACT_EMAIL}</a>` +
        " – eure Angaben sind dort schon eingetragen.");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalLabel;
    }
  });
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
