#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
REPO=kill-fx
DESC="Плагин для After Effects: красивый текст, авто-субтитры по голосу и 110+ пресетов"
command -v git >/dev/null || { echo "Установи git"; exit 1; }
[ -n "$(git config user.name)" ]  || { read -rp "Имя для коммитов: " n; git config user.name "$n"; }
[ -n "$(git config user.email)" ] || { read -rp "Почта с GitHub: " e; git config user.email "$e"; }
[ -d .git ] || git init -b main
git add .
git commit -m "kill.Fx 0.1.0" || true
if command -v gh >/dev/null; then
  gh auth status >/dev/null 2>&1 || gh auth login
  gh repo create "$REPO" --public --source . --remote origin --push --description "$DESC"
  gh repo edit --add-topic after-effects --add-topic adobe --add-topic cep --add-topic subtitles --add-topic whisper --add-topic motion-graphics --add-topic text-animation --add-topic ios-style
else
  echo "Создай пустой репозиторий на https://github.com/new (имя: $REPO, без README)"
  read -rp "Ссылка на него: " URL
  git remote remove origin 2>/dev/null || true
  git remote add origin "$URL"
  git push -u origin main
fi
git tag v0.1.0
git push origin v0.1.0
echo "Готово! Релиз v0.1.0 соберётся сам (вкладка Actions)."
