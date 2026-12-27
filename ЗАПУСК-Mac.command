#!/bin/bash
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then echo "Сначала установите Node.js с сайта https://nodejs.org (кнопка LTS)"; open https://nodejs.org; read -p "Нажмите Enter"; exit 1; fi
(sleep 1.5; open http://localhost:3000) &
node server.js
