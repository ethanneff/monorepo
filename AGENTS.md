# Agents

## Pull requests

Every PR that changes what a user sees (layout, styling, copy, components, screens) includes before and after screenshots in its **Before / After** section, side by side in a table:

```markdown
| Before         | After         |
| -------------- | ------------- |
| ![before](url) | ![after](url) |
```

- **Before** is `master`; **after** is the PR branch. Capture the same screen, viewport, and theme in both.
- Web apps (`apps/web-*`): run `pnpm dev` in the app and capture the changed section at desktop and phone width.
- Mobile apps (`apps/mobile-*`): capture from the iOS Simulator or Android Emulator.
- `gh` can't upload images. When you can't host them, save the PNGs, give their paths in your reply, and write "Screenshots pending" in Before / After so the PR isn't mistaken for complete.
