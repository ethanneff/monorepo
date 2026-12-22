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
- Upload with `gh` 2.103 or later. Reference each file by relative path in the body, such as `![before](./before.png)`, then pass every file: `gh pr create --body-file body.md --attach ./before.png --attach ./after.png`. `gh pr edit` takes the same flags. `gh` replaces the paths with hosted URLs.
- After uploading, run `gh pr view --json body` and confirm no local paths remain. The PR isn't done until the images are in the description.
