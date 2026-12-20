# Isoxya website

The static website for [Isoxya](https://github.com/Isoxya/automator), published
with GitHub Pages from this repository.

## Preview locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Publishing

No build step is needed. Set **Settings → Pages → Build and deployment →
Source** to **GitHub Actions**. The `Deploy site` workflow publishes the
repository root on every push to `main` and can also be started from the
Actions tab. `.nojekyll` keeps Pages from filtering the files.

To update the site, edit `index.html`, `styles.css`, or `script.js` and push to
`main`.

## License

Content is licensed under GPL-3.0-or-later; see [COPYING](COPYING). The Isoxya
icon comes from the automator repository.
