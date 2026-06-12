#!/bin/bash
# Render the icon at 1024 once via headless Chrome, then downsample to all
# iOS/Android standard sizes with sips (Lanczos resampling).
set -euo pipefail

ROOT="/Users/hime/nalsee"
SRC_HTML="${ROOT}/scripts/reference-a.html"
OUT_DIR="${ROOT}/icon-pngs"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

mkdir -p "${OUT_DIR}"

MASTER="${OUT_DIR}/hasangak-1024.png"
"${CHROME}" \
  --headless=new \
  --disable-gpu \
  --hide-scrollbars \
  --force-device-scale-factor=1 \
  --window-size=1024,1024 \
  --screenshot="${MASTER}" \
  "file://${SRC_HTML}" \
  >/dev/null 2>&1

if [[ ! -f "${MASTER}" ]]; then
  echo "✗ Failed to render master 1024 PNG"
  exit 1
fi
echo "✓ master  1024×1024  →  $(basename "${MASTER}")  ($(stat -f%z "${MASTER}") B)"

SIZES=(512 192 180 167 152 144 120 96 87 80 76 72 60 58 48 40 29 20)
for S in "${SIZES[@]}"; do
  OUT="${OUT_DIR}/hasangak-${S}.png"
  sips -Z "${S}" "${MASTER}" --out "${OUT}" >/dev/null 2>&1
  echo "  ✓ ${S}×${S}  →  $(basename "${OUT}")  ($(stat -f%z "${OUT}") B)"
done

echo ""
echo "Done. PNGs in ${OUT_DIR}/"
