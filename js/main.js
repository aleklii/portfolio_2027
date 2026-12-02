const navigationEntry = performance.getEntriesByType("navigation")[0];
if (navigationEntry?.type === "reload" && !window.location.pathname.endsWith("/start.html")) {
    window.location.replace("start.html");
}

// The London slider advances automatically at a steady pace.
const londonSwiper = document.querySelector(".london-swiper");
if (londonSwiper) {
    new Swiper(londonSwiper, {
        loop: true,
        speed: 0,
        allowTouchMove: false,
        autoplay: {
            delay: 500,
            disableOnInteraction: false,
            pauseOnMouseEnter: false,
            waitForTransition: false
        }
    });
}

const lutzSwiper = document.querySelector(".lutz-swiper");
if (lutzSwiper) {
    new Swiper(lutzSwiper, { loop: true });
}

const raumSwiper = document.querySelector(".raum-swiper");
if (raumSwiper) {
    new Swiper(raumSwiper, {
        loop: true,
        slidesPerView: 1,
        speed: 0,
        grabCursor: true,
        allowTouchMove: true,
        autoplay: {
            delay: 500,
            disableOnInteraction: false,
            pauseOnMouseEnter: false,
            waitForTransition: false
        }
    });
}

const londonGallery = document.querySelector(".gallery");
if (londonGallery) {
    const galleryTrack = londonGallery.querySelector(".gallery-track");
    const originalSlides = Array.from(londonGallery.querySelectorAll(".gallery-slide"));

    if (galleryTrack && originalSlides.length > 1) {
        const lastClone = originalSlides[originalSlides.length - 1].cloneNode(true);
        const firstClone = originalSlides[0].cloneNode(true);
        lastClone.setAttribute("aria-hidden", "true");
        firstClone.setAttribute("aria-hidden", "true");
        galleryTrack.prepend(lastClone);
        galleryTrack.append(firstClone);

        const slides = Array.from(galleryTrack.querySelectorAll(".gallery-slide"));
        let currentIndex = 1;
        let pointerStart = null;
        let lastTouchAt = 0;
        let mouseGestureLocked = false;
        let isAnimating = false;
        const queuedDirections = [];
        let mouseResetTimer;
        let wheelReleaseTimer;
        let wheelLocked = false;
        let loopResetTimer;

        const positionTrack = (index, animate = true) => {
            slides.forEach((slide, slideIndex) => {
                slide.classList.toggle("is-active", slideIndex === index);
            });

            const gap = parseFloat(getComputedStyle(galleryTrack).columnGap) || 0;
            const step = slides[0].getBoundingClientRect().width + gap;
            if (!animate) galleryTrack.style.transition = "none";
            galleryTrack.style.transform = `translate3d(-${index * step}px, 0, 0)`;
            if (!animate) {
                galleryTrack.getBoundingClientRect();
                galleryTrack.style.removeProperty("transition");
            }
        };

        const resetLoopEdge = () => {
            if (currentIndex === 0) {
                currentIndex = slides.length - 2;
                positionTrack(currentIndex, false);
            } else if (currentIndex === slides.length - 1) {
                currentIndex = 1;
                positionTrack(currentIndex, false);
            }
        };

        const finishTransition = () => {
            if (!isAnimating) return;
            window.clearTimeout(loopResetTimer);
            resetLoopEdge();
            isAnimating = false;

            const nextDirection = queuedDirections.shift();
            if (nextDirection) moveOneSlide(nextDirection);
        };

        const moveOneSlide = (direction) => {
            if (isAnimating) {
                queuedDirections.push(direction);
                return;
            }

            currentIndex += direction;
            isAnimating = true;
            positionTrack(currentIndex);
            loopResetTimer = window.setTimeout(finishTransition, 600);
        };

        galleryTrack.addEventListener("transitionend", (event) => {
            if (event.target === galleryTrack && event.propertyName === "transform") {
                finishTransition();
            }
        });

        const finishSwipe = (x, y) => {
            if (!pointerStart) return;

            const deltaX = x - pointerStart.x;
            const deltaY = y - pointerStart.y;
            pointerStart = null;

            if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
                moveOneSlide(deltaX < 0 ? 1 : -1);
            }
        };

        londonGallery.addEventListener("mousedown", (event) => {
            if (event.button !== 0 || mouseGestureLocked || Date.now() - lastTouchAt < 800) return;
            pointerStart = {
                type: "mouse",
                x: event.clientX,
                y: event.clientY
            };
        });

        window.addEventListener("mousemove", (event) => {
            if (pointerStart?.type !== "mouse" || mouseGestureLocked) return;

            const deltaX = event.clientX - pointerStart.x;
            const deltaY = event.clientY - pointerStart.y;
            if (Math.abs(deltaX) > 20 && Math.abs(deltaX) > Math.abs(deltaY)) {
                pointerStart = null;
                mouseGestureLocked = true;
                moveOneSlide(deltaX < 0 ? 1 : -1);
                mouseResetTimer = window.setTimeout(() => {
                    mouseGestureLocked = false;
                }, 350);
            }
        });

        window.addEventListener("mouseup", (event) => {
            if (pointerStart?.type === "mouse") {
                finishSwipe(event.clientX, event.clientY);
            }
            mouseGestureLocked = false;
            window.clearTimeout(mouseResetTimer);
        });

        londonGallery.addEventListener("dragstart", (event) => event.preventDefault());

        londonGallery.addEventListener("touchstart", (event) => {
            if (event.touches.length !== 1) {
                pointerStart = null;
                return;
            }

            const touch = event.touches[0];
            pointerStart = {
                type: "touch",
                id: touch.identifier,
                x: touch.clientX,
                y: touch.clientY
            };
        }, { passive: true });

        londonGallery.addEventListener("touchmove", (event) => {
            if (pointerStart?.type !== "touch") return;
            const touch = Array.from(event.touches).find(({ identifier }) => identifier === pointerStart.id);
            if (!touch) return;

            const deltaX = touch.clientX - pointerStart.x;
            const deltaY = touch.clientY - pointerStart.y;
            if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
                if (event.cancelable) event.preventDefault();
                lastTouchAt = Date.now();
                finishSwipe(touch.clientX, touch.clientY);
            }
        }, { passive: false });

        londonGallery.addEventListener("touchend", (event) => {
            if (pointerStart?.type !== "touch") return;
            lastTouchAt = Date.now();
            const touch = Array.from(event.changedTouches).find(({ identifier }) => identifier === pointerStart.id);
            if (touch) finishSwipe(touch.clientX, touch.clientY);
            else pointerStart = null;
        }, { passive: true });

        londonGallery.addEventListener("touchcancel", () => {
            if (pointerStart?.type === "touch") pointerStart = null;
        });

        londonGallery.addEventListener("wheel", (event) => {
            const deltaX = Math.abs(event.deltaX) > Math.abs(event.deltaY)
                ? event.deltaX
                : event.shiftKey ? event.deltaY : 0;
            if (Math.abs(deltaX) < 10) return;

            event.preventDefault();
            if (!wheelLocked) {
                wheelLocked = true;
                moveOneSlide(deltaX > 0 ? 1 : -1);
            }
            window.clearTimeout(wheelReleaseTimer);
            wheelReleaseTimer = window.setTimeout(() => {
                wheelLocked = false;
            }, 350);
        }, { passive: false });

        londonGallery.addEventListener("keydown", (event) => {
            if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
                event.preventDefault();
                moveOneSlide(event.key === "ArrowRight" ? 1 : -1);
            }
        });

        londonGallery.addEventListener("scrollend", resetLoopEdge);
        window.addEventListener("resize", () => {
            positionTrack(currentIndex, false);
            finishTransition();
        });
        positionTrack(currentIndex, false);
    }
}
