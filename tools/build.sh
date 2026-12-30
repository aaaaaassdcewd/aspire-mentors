#!/bin/sh
# Netlify build. site-switch.js decides whether the site or the "being updated" page is published.
set -e
rm -rf dist && mkdir dist
if grep -q 'SITE_OPEN = true' site-switch.js; then
  cp *.html *.js *.css *.png *.svg *.webp dist/
  rm -f dist/site-switch.js
else
  cp maintenance/index.html dist/index.html
  cp maintenance/index.html dist/404.html
  cp favicon.png logo.webp dist/
fi
