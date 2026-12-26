// The client's WhatsApp number: country code + number, digits only, e.g. "91XXXXXXXXXX".
// Left empty in this sample, so WhatsApp asks the visitor to choose a contact.
const WHATSAPP_NUMBER = "";

const waLink = (text) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

document.querySelectorAll("[data-wa]").forEach((a) => {
  a.href = waLink(a.dataset.wa);
  a.target = "_blank";
  a.rel = "noopener";
});

// ---- Videos: only the still image loads until someone presses play ----
document.querySelectorAll(".player").forEach((box) => {
  const { video: file, title } = box.dataset;
  box.style.backgroundImage = `url(videos/${file}.jpg)`;

  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-label", `Play ${title}`);
  button.innerHTML = '<span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2l17 10L5 22z" fill="#14181f"/></svg></span>';
  box.append(button);

  button.addEventListener("click", () => {
    const video = document.createElement("video");
    video.controls = true;
    video.playsInline = true;
    video.poster = `videos/${file}.jpg`;
    video.setAttribute("aria-label", title);
    video.innerHTML =
      `<source src="videos/${file}.mp4" type="video/mp4">` +
      `<source src="videos/${file}.webm" type="video/webm">`;

    // Only one video plays at a time.
    video.addEventListener("play", () => {
      document.querySelectorAll("video").forEach((other) => other !== video && other.pause());
    });
    // The error event fires on the last <source> when no format can be played.
    video.lastElementChild.addEventListener("error", () => {
      const note = document.createElement("p");
      note.className = "fail";
      note.textContent = "This video couldn't load. Check your connection and refresh the page.";
      box.append(note);
    });

    button.replaceWith(video);
    video.focus();
    video.play().catch(() => {}); // If the browser blocks it, the controls are still there.
  });
});

// ---- Timeline menu: the playhead follows the scroll position ----
const clips = [...document.querySelectorAll(".track a")];
const sections = clips.map((a) => document.querySelector(a.hash));
const playhead = document.querySelector(".playhead");

function movePlayhead() {
  const maxScroll = document.documentElement.scrollHeight - innerHeight;
  const bar = 52;
  // Scroll positions where each section starts, squeezed to fit what can actually be scrolled.
  const starts = sections.map((s) => Math.min(maxScroll, s.getBoundingClientRect().top + scrollY - bar));
  starts[0] = 0;
  let i = starts.length - 1;
  while (i > 0 && scrollY < starts[i] - 2) i--;
  const end = i + 1 < starts.length ? starts[i + 1] : maxScroll;
  const part = end > starts[i] ? Math.min(1, Math.max(0, (scrollY - starts[i]) / (end - starts[i]))) : 1;
  playhead.style.transform = `translateX(${clips[i].offsetLeft + clips[i].offsetWidth * part}px)`;
  clips.forEach((a, n) => (n === i ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
}
let queued = false;
const queue = () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; movePlayhead(); });
};
addEventListener("scroll", queue, { passive: true });
addEventListener("resize", queue);
addEventListener("load", queue);
movePlayhead();

// ---- Hide the floating button while the contact form is on screen ----
const floating = document.querySelector(".float");
new IntersectionObserver(([entry]) => floating.classList.toggle("off", entry.isIntersecting))
  .observe(document.querySelector("#contact"));

// ---- Contact form ----
const form = document.querySelector("#form");
document.querySelectorAll("[data-pick]").forEach((a) =>
  a.addEventListener("click", () => { form.service.value = a.dataset.pick; }));

function check(field) {
  const ok = field.value.trim() !== "";
  field.setAttribute("aria-invalid", String(!ok));
  document.getElementById(`${field.id}-err`).hidden = ok;
  return ok;
}
const nameField = document.getElementById("name");
const msgField = document.getElementById("msg");
[nameField, msgField].forEach((f) =>
  f.addEventListener("input", () => f.getAttribute("aria-invalid") === "true" && check(f)));

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const bad = [nameField, msgField].filter((f) => !check(f));
  if (bad.length) return bad[0].focus();

  const link = waLink(
    `Hi Nikhil, I'm ${nameField.value.trim()}.\n` +
    `I need: ${form.service.value}\n\n${msgField.value.trim()}`
  );
  document.getElementById("fallback-link").href = link;
  document.getElementById("fallback").hidden = false;
  window.open(link, "_blank", "noopener");
});
