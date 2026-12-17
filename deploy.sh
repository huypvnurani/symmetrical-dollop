#!/usr/bin/env bash
# Deploy YuhPizza – Tiệm pizza của tôi lên Firebase Hosting.
#   ./deploy.sh              hosting + Firestore rules + đăng nhập ẩn danh
#   ./deploy.sh hosting      chỉ hosting
set -euo pipefail
cd "$(dirname "$0")"

PROJECT_ID="${FIREBASE_PROJECT:-yuhpizza}"
FIREBASE_ACCOUNT="${FIREBASE_ACCOUNT:-huypvn.urani@gmail.com}"
WEB_APP_NAME="yuhpizza-web"
TARGET="${1:-all}"

info() { printf '\033[1;34m▸ %s\033[0m\n' "$*"; }
die()  { printf '\033[1;31m✗ %s\033[0m\n' "$*" >&2; exit 1; }

# firebase-tools mới cần Node >= 20; nếu đang dùng Node cũ thì thử chuyển qua nvm
if [[ "$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)" -lt 20 ]]; then
  export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
  # shellcheck disable=SC1091
  [[ -s "$NVM_DIR/nvm.sh" ]] && source "$NVM_DIR/nvm.sh" && nvm use 22 >/dev/null 2>&1 || true
fi

command -v firebase >/dev/null || die "Chưa có firebase CLI: npm i -g firebase-tools"
firebase login:list 2>/dev/null | grep -q "$FIREBASE_ACCOUNT" \
  || die "Account $FIREBASE_ACCOUNT chưa login: firebase login:add $FIREBASE_ACCOUNT"

FB="firebase --account $FIREBASE_ACCOUNT --project $PROJECT_ID --non-interactive"

# 1. Sinh public/firebase-config.js nếu chưa có
if [[ ! -f public/firebase-config.js ]]; then
  info "Lấy web config của project $PROJECT_ID"
  APP_ID=$($FB apps:list WEB --json | node -e '
    const r = (s => JSON.parse(s.slice(s.indexOf("{"))))(require("fs").readFileSync(0, "utf8")).result || [];
    process.stdout.write(r[0]?.appId || "");')
  if [[ -z "$APP_ID" ]]; then
    info "Chưa có Web app → tạo $WEB_APP_NAME"
    $FB apps:create WEB "$WEB_APP_NAME" >/dev/null
    APP_ID=$($FB apps:list WEB --json | node -e '
      const r = (s => JSON.parse(s.slice(s.indexOf("{"))))(require("fs").readFileSync(0, "utf8")).result || [];
      process.stdout.write(r[0]?.appId || "");')
  fi
  [[ -n "$APP_ID" ]] || die "Không lấy được Web app ID"
  $FB apps:sdkconfig WEB "$APP_ID" --json | node -e '
    const j = (s => JSON.parse(s.slice(s.indexOf("{"))))(require("fs").readFileSync(0, "utf8"));
    const c = j.result?.sdkConfig || j.result;
    const keep = ["apiKey","authDomain","projectId","storageBucket","messagingSenderId","appId"];
    const cfg = Object.fromEntries(keep.filter(k => c[k]).map(k => [k, c[k]]));
    if (!cfg.apiKey) { console.error("sdkconfig không có apiKey"); process.exit(1); }
    process.stdout.write("// Tự sinh bởi deploy.sh — không commit\nexport const firebaseConfig = " + JSON.stringify(cfg, null, 2) + ";\n");
  ' > public/firebase-config.js
  info "Đã ghi public/firebase-config.js"
fi

# 2. Build vào dist/: đóng dấu version cho service worker + ?v= của icon/manifest/js để client nhận bản mới
BUILD="$(date +%Y%m%d%H%M%S)"
rm -rf dist && cp -R public dist
find dist -type f \( -name '*.html' -o -name '*.js' -o -name '*.json' -o -name '*.css' \) \
  -exec sed -i.bak "s/__BUILD__/$BUILD/g" {} +
find dist -name '*.bak' -delete
info "Build $BUILD"

# 3. Deploy (lần đầu tự bật API và tạo database theo location trong firebase.json)
case "$TARGET" in
  hosting) ONLY="hosting" ;;
  all)     ONLY="hosting,firestore,auth" ;;
  *) die "Tham số không hợp lệ: $TARGET (all|hosting)" ;;
esac
info "firebase deploy --only $ONLY ($PROJECT_ID)"
$FB deploy --only "$ONLY"

printf '\n\033[1;32m✓ Xong:\033[0m https://%s.web.app\n' "$PROJECT_ID"
