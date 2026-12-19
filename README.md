# Rakshith — Portfolio

Plain HTML/CSS/JS with no build step and no dependencies. It opens anywhere and deploys anywhere.

```
index.html            Home: hero, work, process, numbers, services, about, contact
work/*.html           Case studies: pos, granicus, hrms, merchant, delivery
assets/css/style.css  Design tokens at the top (colours, type, radii)
assets/js/main.js     Cursor, word rotator, reveals, stacked cards, process story, TOC
assets/img/           Project covers + portrait
```

## Run locally
```
ruby -run -e httpd . -p 4321
```
Then open http://localhost:4321

## Hosting
Hosted on GitHub Pages: everything at the top level of this repository is served as-is.
