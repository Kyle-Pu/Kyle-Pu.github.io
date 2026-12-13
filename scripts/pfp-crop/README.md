# Homepage portrait crop tool

Local-only dev tool. It is not imported by the site and never ships in the
build.

```bash
npm run crop-pfp
```

This opens `http://127.0.0.1:4176/` with the portrait inside a square preview.

- **Drag** anywhere in the square to move the photo.
- **Zoom** with the slider or the mouse wheel.
- **Arrow keys** nudge the crop 1px (`Shift` = 10px).
- **Save crop** bakes the selected square into `src/imgs/pfp_home.png`.

If `npm start` is running and the homepage imports `pfp_home.png`, the page
picks up the new crop immediately.

## Changing the source photo

`config.json` points at the original to crop:

```json
{
  "source": "src/imgs/your-photo.png",
  "output": "src/imgs/pfp_home.png"
}
```

Either update `source` there or pass a file for one run:

```bash
npm run crop-pfp -- --source src/imgs/new-photo.png
```

The last crop is remembered in `state.json` (gitignored). If the source photo
changes, the tool starts from a fresh full-width crop.
