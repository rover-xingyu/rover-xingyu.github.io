(function () {
  document.querySelectorAll("a[href]").forEach((link) => {
    const href = link.getAttribute("href");
    if (
      !href ||
      href.startsWith("#") ||
      href.startsWith("mailto:") ||
      href.startsWith("tel:") ||
      href.startsWith("javascript:")
    ) {
      return;
    }

    link.target = "_blank";

    const rel = new Set((link.getAttribute("rel") || "").split(/\s+/).filter(Boolean));
    rel.add("noopener");
    link.setAttribute("rel", Array.from(rel).join(" "));
  });

  document.querySelectorAll(".media-swap").forEach((media) => {
    const video = media.querySelector("video");

    function activate() {
      media.classList.add("is-active");
      if (!video) {
        return;
      }

      if (video.readyState === 0) {
        video.load();
      }

      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          media.classList.remove("is-active");
        });
      }
    }

    function deactivate() {
      media.classList.remove("is-active");
      if (!video) {
        return;
      }

      video.pause();
      try {
        video.currentTime = 0;
      } catch (error) {
        // Some browsers disallow seeking before metadata is available.
      }
    }

    media.addEventListener("pointerenter", activate);
    media.addEventListener("pointerleave", deactivate);
    media.addEventListener("focusin", activate);
    media.addEventListener("focusout", deactivate);
  });
})();
