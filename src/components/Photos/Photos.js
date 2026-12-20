import React, { useEffect, useMemo, useRef, useState } from "react";
import "./Photos.css";
import { photos } from "./photosData";

const GAP = 6; // px between photos, both directions

// Justified layout: pack photos into rows that always span the full width,
// the way Google Photos and editorial galleries do it.
function buildRows(ratios, width, targetHeight) {
  const rows = [];
  let row = [];
  let ratioSum = 0;

  const commitRow = (isLast) => {
    const available = width - GAP * (row.length - 1);
    const justifiedHeight = available / ratioSum;

    let height = justifiedHeight;
    let fill = true;

    // A short final row shouldn't stretch into giant tiles — keep it at the
    // target height and let it sit left-aligned instead.
    if (isLast && justifiedHeight > targetHeight * 1.35) {
      height = targetHeight;
      fill = false;
    }

    rows.push({ items: row, height, fill });
    row = [];
    ratioSum = 0;
  };

  ratios.forEach((ratio, index) => {
    row.push({ ratio, index });
    ratioSum += ratio;

    const available = width - GAP * (row.length - 1);
    if (available > 0 && available / ratioSum <= targetHeight) {
      commitRow(false);
    }
  });

  if (row.length > 0) commitRow(true);
  return rows;
}

// Convert rows into absolute tile positions, so tiles can glide to new spots
// when the window resizes.
function layoutPhotos(ratios, width, targetHeight) {
  const rows = buildRows(ratios, width, targetHeight);
  const tiles = [];
  let y = 0;

  rows.forEach((row) => {
    let x = 0;

    row.items.forEach((item, itemIndex) => {
      const isLastInRow = itemIndex === row.items.length - 1;
      const widthForTile =
        row.fill && isLastInRow ? width - x : row.height * item.ratio;

      tiles.push({
        index: item.index,
        x,
        y,
        width: widthForTile,
        height: row.height,
      });

      x += widthForTile + GAP;
    });

    y += row.height + GAP;
  });

  return { tiles, height: rows.length > 0 ? y - GAP : 0 };
}

function Photos() {
  const gridRef = useRef(null);
  const closeButtonRef = useRef(null);
  const [width, setWidth] = useState(0);
  const [loaded, setLoaded] = useState(() => photos.map(() => false));
  const [activeIndex, setActiveIndex] = useState(null);

  // Aspect ratios come from the thumbnail build, so the mosaic is laid out
  // correctly on the first paint — images just fade into their reserved spots
  // instead of re-sorting the grid as they arrive.
  const ratios = useMemo(() => photos.map((photo) => photo.ratio), []);

  // Track the mosaic's width so the layout reflows on resize.
  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;

    const update = () => setWidth(el.clientWidth);
    update();

    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Reveal each photo only once it has fully decoded.
  const handleImageReady = (index) => {
    setLoaded((prev) => {
      if (prev[index]) return prev;
      const next = [...prev];
      next[index] = true;
      return next;
    });
  };

  // Keyboard controls for the enlarged view.
  useEffect(() => {
    if (activeIndex === null) return;

    const handleKey = (event) => {
      if (event.key === "Escape") {
        setActiveIndex(null);
      } else if (event.key === "ArrowRight") {
        setActiveIndex((prev) =>
          prev === null ? prev : (prev + 1) % photos.length
        );
      } else if (event.key === "ArrowLeft") {
        setActiveIndex((prev) =>
          prev === null ? prev : (prev - 1 + photos.length) % photos.length
        );
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [activeIndex]);

  // Keep the page behind the enlarged photo from scrolling.
  useEffect(() => {
    if (activeIndex === null) return;

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [activeIndex]);

  // Move focus into the enlarged view so Escape and arrows work right away.
  useEffect(() => {
    if (activeIndex === null) return;
    closeButtonRef.current?.focus();
  }, [activeIndex]);

  // Swipe left/right on touch screens to move between photos.
  const touchStartRef = useRef(null);
  const lastSwipeRef = useRef(0);

  const handleTouchStart = (event) => {
    const touch = event.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || photos.length < 2) return;

    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    // Ignore taps and mostly-vertical gestures.
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)) return;

    lastSwipeRef.current = Date.now();
    setActiveIndex((prev) => {
      if (prev === null) return prev;
      const step = dx < 0 ? 1 : -1;
      return (prev + step + photos.length) % photos.length;
    });
  };

  const targetHeight = width < 640 ? 170 : width < 1024 ? 230 : 280;

  const layout = useMemo(() => {
    if (!width) return { tiles: [], height: 0 };
    return layoutPhotos(ratios, width, targetHeight);
  }, [ratios, width, targetHeight]);

  const activePhoto = activeIndex === null ? null : photos[activeIndex];

  return (
    <div className="PhotosPage">
      <div className="PhotosHeader">
        <h1 className="PhotosHeading">Photos</h1>
        <div className="PhotosControls">
          <span className="PhotosCount">{photos.length} photos</span>
        </div>
      </div>

      {photos.length === 0 && (
        <p className="PhotosEmpty">
          No photos yet — drop images into src/components/Photos/photos.
        </p>
      )}

      <div
        className="PhotoMosaic"
        ref={gridRef}
        style={{ height: `${layout.height}px` }}
      >
        {layout.tiles.map((tile) => {
          const photo = photos[tile.index];
          const isLoaded = loaded[tile.index];
          const hasInfo = Boolean(photo.header || photo.caption);

          return (
            <figure
              className="PhotoTile"
              key={tile.index}
              style={{
                transform: `translate3d(${tile.x}px, ${tile.y}px, 0)`,
                width: `${tile.width}px`,
                height: `${tile.height}px`,
              }}
              onClick={() => setActiveIndex(tile.index)}
              role="button"
              tabIndex={0}
              aria-label={`Enlarge ${photo.alt || photo.header || "photo"}`}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  setActiveIndex(tile.index);
                }
              }}
            >
              <div className={`PhotoFrame${isLoaded ? " Loaded" : ""}`}>
                <img
                  src={photo.src}
                  srcSet={photo.srcSet}
                  sizes={`${Math.ceil(tile.width)}px`}
                  alt={photo.alt || photo.header || ""}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  onLoad={() => handleImageReady(tile.index)}
                  onError={() => handleImageReady(tile.index)}
                />
                {hasInfo && isLoaded && (
                  <figcaption className="PhotoOverlay">
                    {photo.header && (
                      <span className="PhotoHeader">{photo.header}</span>
                    )}
                    {photo.caption && (
                      <span className="PhotoCaption">{photo.caption}</span>
                    )}
                  </figcaption>
                )}
              </div>
            </figure>
          );
        })}
      </div>

      {activePhoto && (
        <div
          className="PhotoLightbox"
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.alt || activePhoto.header || "Photo"}
          onClick={() => {
            // A swipe on the backdrop shouldn't also close the view.
            if (Date.now() - lastSwipeRef.current < 400) return;
            setActiveIndex(null);
          }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={() => {
            touchStartRef.current = null;
          }}
        >
          <button
            className="PhotoLightboxClose"
            ref={closeButtonRef}
            onClick={() => setActiveIndex(null)}
            aria-label="Close photo"
          >
            ×
          </button>

          {photos.length > 1 && (
            <>
              <button
                className="PhotoLightboxNav PhotoLightboxPrev"
                onClick={(event) => {
                  event.stopPropagation();
                  setActiveIndex(
                    (activeIndex - 1 + photos.length) % photos.length
                  );
                }}
                aria-label="Previous photo"
              >
                ‹
              </button>
              <button
                className="PhotoLightboxNav PhotoLightboxNext"
                onClick={(event) => {
                  event.stopPropagation();
                  setActiveIndex((activeIndex + 1) % photos.length);
                }}
                aria-label="Next photo"
              >
                ›
              </button>
            </>
          )}

          <figure
            className="PhotoLightboxFigure"
            onClick={(event) => event.stopPropagation()}
          >
            <img
              src={activePhoto.src}
              srcSet={activePhoto.srcSet}
              sizes="100vw"
              alt={activePhoto.alt || activePhoto.header || ""}
              draggable={false}
            />
            {(activePhoto.header || activePhoto.caption) && (
              <figcaption className="PhotoLightboxCaption">
                {activePhoto.header && (
                  <span className="PhotoLightboxHeader">
                    {activePhoto.header}
                  </span>
                )}
                {activePhoto.caption && (
                  <span className="PhotoLightboxText">
                    {activePhoto.caption}
                  </span>
                )}
              </figcaption>
            )}
          </figure>
        </div>
      )}
    </div>
  );
}

export default Photos;
