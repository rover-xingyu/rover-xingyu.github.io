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

  document.querySelectorAll(".media-swap:not(.media-loopvim)").forEach((media) => {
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

  const preview = document.querySelector(".media-loopvim");
  if (!preview) return;
  const film = preview.querySelector("video");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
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
    preview.setAttribute("aria-pressed", "false");
  }

  async function startPreview(fromHover = false) {
    if (playback) return;
    const request = { fromHover };
    playback = request;

    function reveal() {
      preview.classList.add("is-active");
      preview.setAttribute("aria-pressed", "true");
    }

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
        reveal();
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
      reveal();
    } catch {
      clearTimeout(request.timer);
      playAnimatedImage();
    }
  }

  preview.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse" && !reducedMotion.matches) startPreview(true);
  });
  preview.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse" && playback?.fromHover) stopPreview();
  });
  preview.addEventListener("click", () => playback ? stopPreview() : startPreview());
  preview.addEventListener("blur", stopPreview);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopPreview();
  });
})();
