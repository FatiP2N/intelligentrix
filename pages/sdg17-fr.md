<iframe class="auto-height" id="sdg17frame" src="sdg17/index.html#fr" title="Indicateur SDG 17 : partenariats scientifiques pour les ODD" style="display:block;width:100%;height:85vh;border:0"></iframe>

<script>
/* Full width for this tab, and a frame that grows with the dashboard (no inner scrollbar). */
(() => {
  const f = document.getElementById("sdg17frame");
  const box = f && f.closest(".custom");
  if (box) { box.style.maxWidth = "none"; box.style.marginTop = "0"; }
  if (window.__ixSdgHeight) return;
  window.__ixSdgHeight = true;
  window.addEventListener("message", e => {
    const d = e.data, fr = document.getElementById("sdg17frame");
    if (!d || d.type !== "ix-height" || !(d.h > 0) || !fr || fr.contentWindow !== e.source) return;
    fr.style.height = Math.min(Math.ceil(d.h) + 4, 30000) + "px";
  });
})();
</script>
