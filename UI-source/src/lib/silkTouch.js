// "Silk touch": a soft sheen that follows the pointer over .silk surfaces and a
// ripple where buttons are pressed. One delegated listener for the whole app.
export function installSilkTouch() {
  const move = (e) => {
    const el = e.target.closest?.(".silk");
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  const press = (e) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = e.target.closest?.("button");
    if (!el || el.disabled) return;
    const dot = document.createElement("span");
    dot.className = "gl-ripple";
    dot.style.left = `${e.clientX}px`;
    dot.style.top = `${e.clientY}px`;
    document.body.appendChild(dot);
    setTimeout(() => dot.remove(), 600);
  };
  document.addEventListener("pointermove", move, { passive: true });
  document.addEventListener("pointerdown", press, { passive: true });
  return () => {
    document.removeEventListener("pointermove", move);
    document.removeEventListener("pointerdown", press);
  };
}
