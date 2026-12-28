#!/bin/sh

# Exports release bundles and fails if test code is inside: one for production,
# and one with the environment a leftover .env.local gives. To see it fail, run
# it as `check-bundle.sh staging`. Then compiles production for Hermes, which
# refuses some code that other engines run.

set -e

cd "$(dirname "$0")/.."

folder=$(mktemp -d)
trap 'rm -rf "$folder"' EXIT

sed -n 's/^\(EXPO_PUBLIC_[A-Z_]*\)=$/\1/p' .env.example >"$folder/keys"
while read -r key; do
  export "$key=placeholder"
done <"$folder/keys"
export CHECK_BUNDLE=true

check() {
  export EXPO_PUBLIC_ENVIRONMENT="$1"

  # Minified code would hide the names below.
  pnpm exec expo export --clear --platform ios --platform android \
    --no-bytecode --no-minify --output-dir "$folder/$1"

  for platform in ios android; do
    bundle=$(find "$folder/$1/_expo/static/js/$platform" -name '*.js')

    # Text every bundle has, so a missing bundle can't pass.
    if ! grep -q '30 Days of Courage' "$bundle"; then
      echo "The $platform bundle for $1 has no app code in it" >&2
      exit 1
    fi

    found=$(grep -Eo 'standInStore|backend\.invalid|TestMenu|GalleryScreen|stretch://test' "$bundle" | sort -u)
    if [ -n "$found" ]; then
      echo "The $platform bundle for $1 has test code in it:" "$found" >&2
      exit 1
    fi
  done
}

if [ -n "$1" ]; then
  check "$1"
else
  check production
  check development
fi
echo 'No test code in the release bundles'

# A separate export, because Metro writes different code for bytecode.
EXPO_PUBLIC_ENVIRONMENT=production pnpm exec expo export --clear \
  --platform ios --platform android --output-dir "$folder/bytecode"

for platform in ios android; do
  if [ -z "$(find "$folder/bytecode/_expo/static/js/$platform" -name '*.hbc')" ]; then
    echo "The $platform bundle was not compiled for Hermes" >&2
    exit 1
  fi
done
echo 'The release bundles compile for Hermes'
