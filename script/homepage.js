(function () {
  function removeAlphaXivBadges(root) {
    const scope = root && root.nodeType === 1 ? root : document;
    const alphaXivSelector =
      'a[href*="alphaxiv" i], [class*="alphaxiv" i], [id*="alphaxiv" i], [aria-label*="alphaxiv" i], [title*="alphaxiv" i], a, button, [role="button"], span';
    const candidates = [];

    if (scope.matches && scope.matches(alphaXivSelector)) {
      candidates.push(scope);
    }

    candidates.push(...scope.querySelectorAll(alphaXivSelector));

    candidates.forEach((node) => {
      if (!node.closest(".paper")) {
        return;
      }

      const haystack = [
        node.getAttribute("href"),
        node.getAttribute("class"),
        node.getAttribute("id"),
        node.getAttribute("aria-label"),
        node.getAttribute("title"),
        node.children.length === 0 || node.matches("a, button, [role='button']")
          ? node.textContent
          : "",
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      if (!haystack.includes("alphaxiv")) {
        return;
      }

      const target = node.closest("a, button") || node;
      if (target.closest(".paper")) {
        target.remove();
      }
    });
  }

  removeAlphaXivBadges(document);

  const alphaXivObserver = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        removeAlphaXivBadges(node);
      });
    });
  });

  alphaXivObserver.observe(document.body, {
    childList: true,
    subtree: true,
  });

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

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  document.querySelectorAll(".media-swap:not(.media-loopvim)").forEach((media) => {
    const video = media.querySelector("video");

    async function activate() {
      if (!video) {
        media.classList.add("is-active");
        return;
      }

      if (reducedMotion.matches || !video.paused) return;
      try {
        // Keep the cover visible until playback starts.
        await video.play();
        if (!video.paused) media.classList.add("is-active");
      } catch {
        // Playback can be interrupted by a quick pointer exit.
      }
    }

    function deactivate() {
      media.classList.remove("is-active");
      if (!video) {
        return;
      }

      video.pause();
      if (video.readyState) video.currentTime = 0;
    }

    media.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "touch" || !video) activate();
    });
    media.addEventListener("pointerleave", (event) => {
      if ((event.pointerType !== "touch" || !video) && !media.matches(":focus-visible")) deactivate();
    });
    media.addEventListener("focusin", () => {
      // A tap on a standalone demo can play it. Linked previews navigate directly.
      if (!media.matches("a") || media.matches(":focus-visible")) activate();
    });
    media.addEventListener("focusout", deactivate);
  });

  const preview = document.querySelector(".media-loopvim");
  if (!preview) return;
  const film = preview.querySelector("video");
  let playback;
  let useAnimatedImage = false;

  function stopPreview() {
    if (!playback) return;
    clearTimeout(playback.timer);
    playback.image?.remove();
    playback = null;
    film.pause();
    if (film.readyState) film.currentTime = 0;
    preview.classList.remove("is-active");
  }

  async function startPreview() {
    if (playback || reducedMotion.matches) return;
    const request = {};
    playback = request;

    async function playAnimatedImage() {
      if (playback !== request || request.image) return;
      const image = new Image();
      request.image = image;
      image.className = "motion-backup";
      image.alt = "";
      image.src = "img/loopvim/boxed-motion.webp";
      try {
        await image.decode();
        if (playback !== request || preview.classList.contains("is-active")) return;
        useAnimatedImage = true;
        film.pause();
        preview.append(image);
        preview.classList.add("is-active");
      } catch {
        if (playback === request && !preview.classList.contains("is-active")) stopPreview();
      }
    }

    if (useAnimatedImage) return playAnimatedImage();
    if (!film.hasAttribute("src")) {
      const pixels = preview.clientWidth * window.devicePixelRatio;
      film.src = pixels > 640 && !navigator.connection?.saveData
        ? "img/loopvim/boxed-hd.mp4" : "img/loopvim/boxed-light.mp4";
    }
    request.timer = setTimeout(playAnimatedImage, 3500);
    try {
      await film.play();
      if (playback !== request) return;
      clearTimeout(request.timer);
      preview.classList.add("is-active");
    } catch {
      clearTimeout(request.timer);
      playAnimatedImage();
    }
  }

  preview.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") startPreview();
  });
  preview.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse" && !preview.matches(":focus-visible")) stopPreview();
  });
  preview.addEventListener("focus", () => {
    if (preview.matches(":focus-visible")) startPreview();
  });
  preview.addEventListener("blur", stopPreview);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopPreview();
  });
})();
