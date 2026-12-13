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
  const [width, setWidth] = useState(0);
  const [loaded, setLoaded] = useState(() => photos.map(() => false));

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

  const targetHeight = width < 640 ? 170 : width < 1024 ? 230 : 280;

  const layout = useMemo(() => {
    if (!width) return { tiles: [], height: 0 };
    return layoutPhotos(ratios, width, targetHeight);
  }, [ratios, width, targetHeight]);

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
    </div>
  );
}

export default Photos;
