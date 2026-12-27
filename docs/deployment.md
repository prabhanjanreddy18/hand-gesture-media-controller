# Release checks

## Web

Use Node.js 24 and the committed npm lockfile. Follow the [test guide](testing.md) for local checks. The Vite base is `/hand-gesture-media-controller/`. Hash routes keep browser refreshes on the same static entry point. Keep the model, both WASM variants and JS loaders, sample, icon, human-hand WebP and notices in source control. Vite refreshes the WASM files from the pinned MediaPipe package.

The [workflow](../.github/workflows/deploy.yml) builds changes to the web project and workflow on `main`. Only the manual workflow on `main` can run the deployment job. It uploads the contents of `web/dist` and uses the `github-pages` environment. Only the deploy job has Pages write and OIDC permissions.

Before public distribution, confirm permission for the supplied [artwork](artwork.md) and retain the [copyright notice](../COPYRIGHT.md). Review the diff and ensure the original root controller and requirements remain intact. For a future deployment, enable GitHub Actions as the Pages source and restrict the environment to reviewed commits on the main branch. Verify hash-route refreshes, local assets, a permitted YouTube embed and camera shutdown on HTTPS. See [GitHub Pages workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Windows

The desktop specification includes the shared model and MediaPipe data files. Packaging requires PyInstaller installed separately. Before distributing binaries, review dependency advisories and license obligations, including Qt, and test on a clean Windows machine with a real camera and a supported media player. There is no automated Windows release job.
