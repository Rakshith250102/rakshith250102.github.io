# Rakshith — Portfolio

Plain HTML/CSS/JS with no build step and no dependencies. It opens anywhere and deploys anywhere.

```
index.html            Home: hero desk, work decks, process, rules, path, tools keyboard, contact
assets/css|js/pip.*   Pip, the silent site pet, on every page (off switch in the home accessibility panel)
assets/css/home.css   Home styles (tokens at the top, a11y modes at the bottom)
assets/js/home.js     Home interactions (no dependencies)
work/*.html           Case studies: client (pos, hrms, merchant, delivery) + self-initiated (ledger, verify, clinic, civic)
assets/img/<project>/ Boards for the self-initiated case studies
assets/css/style.css  Case-study styles
assets/js/main.js     Case-study interactions
assets/img/           Project covers
```

## Run locally
```
ruby -run -e httpd . -p 4321
```
Then open http://localhost:4321

## Hosting
Hosted on GitHub Pages: everything at the top level of this repository is served as-is.
