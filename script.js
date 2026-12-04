(() => {
  const header = document.querySelector(".site-header");
  let headerQueued = false;

  const syncHeader = () => {
    header?.classList.toggle("is-scrolled", window.scrollY > 8);
    headerQueued = false;
  };

  if (header) {
    syncHeader();
    window.addEventListener("scroll", () => {
      if (headerQueued) return;
      headerQueued = true;
      requestAnimationFrame(syncHeader);
    }, { passive: true });
  }

  const revealItems = Array.from(document.querySelectorAll("[data-reveal]"));
  if (revealItems.length) {
    if ("IntersectionObserver" in window) {
      const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        });
      }, {
        threshold: 0.12,
        rootMargin: "0px 0px -8% 0px",
      });

      revealItems.forEach((item) => revealObserver.observe(item));
    } else {
      revealItems.forEach((item) => item.classList.add("is-visible"));
    }
  }

  const carousels = document.querySelectorAll("[data-carousel]");

  carousels.forEach((root) => {
    const viewport = root.querySelector(".carousel-viewport");
    const track = root.querySelector(".carousel-track");
    const slides = Array.from(root.querySelectorAll(".carousel-slide"));
    const dotsWrap = root.querySelector(".carousel-dots");
    const count = root.querySelector(".carousel-count");
    const prev = root.querySelector(".carousel-prev");
    const next = root.querySelector(".carousel-next");
    const toggle = root.querySelector(".carousel-toggle");
    if (!viewport || !track || slides.length === 0 || !dotsWrap) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const autoplayDelay = 6000;

    let active = Math.max(0, slides.findIndex((slide) => slide.classList.contains("is-active")));
    let dots = [];
    let drag = null;
    let scrollFrame = 0;
    let resizeTimer;
    let autoplayTimer = 0;
    let resumeTimer = 0;
    let autoplayEnabled = !motionQuery.matches;
    let isVisible = false;
    let focusPaused = false;

    const scrollBehavior = () => (motionQuery.matches ? "auto" : "smooth");
    const clamp = (value) => Math.max(0, Math.min(slides.length - 1, value));
    const centerFor = (index) => {
      const slide = slides[index];
      return slide.offsetLeft + slide.offsetWidth / 2 - viewport.clientWidth / 2;
    };

    const nearestIndex = () => {
      let best = 0;
      let distance = Infinity;
      slides.forEach((slide, index) => {
        const nextDistance = Math.abs(centerFor(index) - viewport.scrollLeft);
        if (nextDistance < distance) {
          best = index;
          distance = nextDistance;
        }
      });
      return best;
    };

    const render = () => {
      slides.forEach((slide, index) => {
        slide.classList.toggle("is-active", index === active);
        slide.setAttribute("aria-hidden", index === active ? "false" : "true");
      });

      dots.forEach((dot, index) => {
        dot.setAttribute("aria-current", index === active ? "true" : "false");
      });

      if (count) {
        count.textContent = `${active + 1} / ${slides.length}`;
      }
      if (prev) {
        prev.disabled = active === 0;
      }
      if (next) {
        next.disabled = active === slides.length - 1;
      }
    };

    const scrollToIndex = (index, behavior = scrollBehavior()) => {
      viewport.scrollTo({ left: centerFor(index), behavior });
    };

    const stopAutoplay = () => {
      if (autoplayTimer) {
        clearTimeout(autoplayTimer);
        autoplayTimer = 0;
      }
    };

    const canAutoplay = () => (
      autoplayEnabled &&
      isVisible &&
      !focusPaused &&
      !drag &&
      !document.hidden &&
      !motionQuery.matches &&
      slides.length > 1
    );

    const scheduleAutoplay = () => {
      stopAutoplay();
      if (!canAutoplay()) return;
      autoplayTimer = window.setTimeout(() => {
        autoplayTimer = 0;
        const target = (active + 1) % slides.length;
        scrollToIndex(target, scrollBehavior());
        scheduleAutoplay();
      }, autoplayDelay);
    };

    const updateToggle = () => {
      if (!toggle) return;
      root.classList.toggle("no-autoplay", motionQuery.matches || slides.length < 2);
      toggle.textContent = autoplayEnabled ? "Pause" : "Play";
      toggle.setAttribute("aria-label", autoplayEnabled ? "Pause automatic rotation" : "Start automatic rotation");
    };

    const go = (index) => {
      scrollToIndex(clamp(index));
      scheduleAutoplay();
    };

    const buildDots = () => {
      dotsWrap.innerHTML = "";
      dots = [];

      slides.forEach((slide, index) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "carousel-dot";
        dot.setAttribute("aria-current", index === active ? "true" : "false");

        const title = slide.querySelector("h3")?.textContent?.trim();
        dot.setAttribute("aria-label", title ? `Show ${title}` : `Show feature ${index + 1}`);
        dot.addEventListener("click", () => go(index));

        dotsWrap.appendChild(dot);
        dots.push(dot);
      });
    };

    const syncFromScroll = () => {
      scrollFrame = 0;
      const index = nearestIndex();
      if (index === active) return;
      active = index;
      render();
    };

    const pauseForInput = () => {
      stopAutoplay();
      if (resumeTimer) clearTimeout(resumeTimer);
      resumeTimer = window.setTimeout(() => {
        resumeTimer = 0;
        scheduleAutoplay();
      }, 1200);
    };

    const finishDrag = (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      const moved = drag.moved;
      drag = null;
      root.classList.remove("is-dragging");
      if (viewport.hasPointerCapture?.(event.pointerId)) {
        viewport.releasePointerCapture(event.pointerId);
      }
      if (moved) {
        scrollToIndex(nearestIndex(), scrollBehavior());
      }
      scheduleAutoplay();
    };

    prev?.addEventListener("click", () => go(active - 1));
    next?.addEventListener("click", () => go(active + 1));

    toggle?.addEventListener("click", () => {
      autoplayEnabled = !autoplayEnabled;
      focusPaused = false;
      updateToggle();
      scheduleAutoplay();
    });

    root.addEventListener("keydown", (event) => {
      let target = null;
      if (event.key === "ArrowLeft") target = active - 1;
      if (event.key === "ArrowRight") target = active + 1;
      if (event.key === "Home") target = 0;
      if (event.key === "End") target = slides.length - 1;
      if (target === null) return;
      event.preventDefault();
      go(target);
    });

    root.addEventListener("focusin", (event) => {
      if (!event.target.matches(":focus-visible")) return;
      focusPaused = true;
      stopAutoplay();
    });

    root.addEventListener("focusout", (event) => {
      if (root.contains(event.relatedTarget)) return;
      focusPaused = false;
      scheduleAutoplay();
    });

    viewport.addEventListener("scroll", () => {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(syncFromScroll);
    }, { passive: true });

    viewport.addEventListener("pointerdown", (event) => {
      stopAutoplay();
      if (event.pointerType !== "mouse") return;
      if (event.button !== 0) return;
      event.preventDefault();

      drag = {
        id: event.pointerId,
        startX: event.clientX,
        scrollLeft: viewport.scrollLeft,
        moved: false,
      };
      viewport.setPointerCapture?.(event.pointerId);
      root.classList.add("is-dragging");
      viewport.scrollTo({ left: viewport.scrollLeft, behavior: "auto" });
    });

    viewport.addEventListener("pointermove", (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      const deltaX = event.clientX - drag.startX;
      if (Math.abs(deltaX) > 4) drag.moved = true;
      viewport.scrollLeft = drag.scrollLeft - deltaX;
    });

    viewport.addEventListener("pointerup", (event) => {
      if (event.pointerType !== "mouse") {
        scheduleAutoplay();
        return;
      }
      finishDrag(event);
    });

    viewport.addEventListener("pointercancel", (event) => {
      if (event.pointerType !== "mouse") {
        scheduleAutoplay();
        return;
      }
      finishDrag(event);
    });

    viewport.addEventListener("wheel", (event) => {
      const horizontal = event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (horizontal) pauseForInput();
    }, { passive: true });

    viewport.addEventListener("dragstart", (event) => event.preventDefault());

    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        viewport.scrollTo({ left: centerFor(active), behavior: "auto" });
        syncFromScroll();
      }, 120);
    });

    if ("IntersectionObserver" in window) {
      const visibilityObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          isVisible = entry.isIntersecting;
          if (isVisible) {
            scheduleAutoplay();
          } else {
            stopAutoplay();
          }
        });
      }, { threshold: 0.3 });

      visibilityObserver.observe(root);
    } else {
      isVisible = true;
      scheduleAutoplay();
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stopAutoplay();
      } else {
        scheduleAutoplay();
      }
    });

    const syncMotionPreference = () => {
      if (motionQuery.matches) {
        autoplayEnabled = false;
        focusPaused = false;
        stopAutoplay();
      } else if (!autoplayEnabled) {
        autoplayEnabled = true;
      }
      updateToggle();
      scheduleAutoplay();
    };

    motionQuery.addEventListener?.("change", syncMotionPreference);

    buildDots();
    render();
    updateToggle();
    viewport.scrollTo({ left: centerFor(active), behavior: "auto" });
    syncFromScroll();
  });

  window.__isoxyaReady = true;
})();
