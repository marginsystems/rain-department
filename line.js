/**
 * Writes one line of the overlay. A new message fades in after the old one has faded out.
 * Text of the same kind, such as the distance to the same place, changes in place.
 */
export function line(el) {
  let shown = "",
    shownKind = "",
    wanted = "",
    wantedKind = "",
    fading = false;
  return (text, kind = text) => {
    wantedKind = kind;
    if (text === wanted) return;
    wanted = text;
    if (fading) return;
    if (shown && text && kind === shownKind) {
      el.textContent = shown = text;
      return;
    }
    fading = true;
    const out = el.animate(
      [{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }],
      { duration: shown ? 140 : 1, easing: "ease-in", fill: "forwards" },
    );
    out.onfinish = () => {
      el.textContent = shown = wanted;
      shownKind = wantedKind;
      fading = false;
      if (shown)
        el.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 240,
          easing: "ease-out",
        });
      out.cancel();
    };
  };
}
