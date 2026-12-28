#!/bin/sh

# Exports a production bundle and fails if test code is inside. To see it fail,
# run it as `check-bundle.sh staging`.

set -e

cd "$(dirname "$0")/.."

folder=$(mktemp -d)
trap 'rm -rf "$folder"' EXIT

sed -n 's/^\(EXPO_PUBLIC_[A-Z_]*\)=$/\1/p' .env.example >"$folder/keys"
while read -r key; do
  export "$key=placeholder"
done <"$folder/keys"
export EXPO_PUBLIC_ENVIRONMENT="${1:-production}"

# Minified code would hide the names below.
pnpm exec expo export --clear --platform ios --platform android \
  --no-bytecode --no-minify --output-dir "$folder/bundle"

for platform in ios android; do
  bundle=$(find "$folder/bundle/_expo/static/js/$platform" -name '*.js')

  # Text every bundle has, so a missing bundle can't pass.
  if ! grep -q '30 Days of Courage' "$bundle"; then
    echo "The $platform bundle has no app code in it" >&2
    exit 1
  fi

  found=$(grep -Eo 'standInStore|TestMenu|GalleryScreen|stretch://test' "$bundle" | sort -u)
  if [ -n "$found" ]; then
    echo "The $platform bundle has test code in it:" "$found" >&2
    exit 1
  fi
done

echo 'No test code in the production bundles'
