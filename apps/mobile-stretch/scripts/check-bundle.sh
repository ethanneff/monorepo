#!/bin/sh

# Makes release bundles and fails if test code is inside. The first is what the
# stores get, compiled for Hermes, which refuses some code that other engines
# run. The second has the environment a leftover .env.local gives. It needs no
# keys. To see it fail, run it as `check-bundle.sh staging`.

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
  EXPO_PUBLIC_ENVIRONMENT="$1" pnpm exec expo export --clear --source-maps \
    --platform ios --platform android --output-dir "$folder/$1"

  for platform in ios android; do
    # A bundle that Hermes did not compile has another ending.
    map=$(find "$folder/$1/_expo/static/js/$platform" -name '*.hbc.map')
    if [ -z "$map" ]; then
      echo "The $platform bundle for $1 was not compiled for Hermes" >&2
      exit 1
    fi
    node scripts/findTestCode.mjs "$map" "$platform bundle for $1"
  done
}

if [ -n "$1" ]; then
  check "$1"
else
  check production
  check development
fi
echo 'No test code in the release bundles, and Hermes compiles them'
