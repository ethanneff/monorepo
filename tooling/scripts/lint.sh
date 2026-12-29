#!/bin/sh

# Run TypeScript compilation and ESLint
# In CI mode, we only check, and without the ESLint cache: it misses errors that come from changed types
# In local mode, we use caching and fix issues

set -e

mkdir -p .cache

if [ "$CI" = "true" ]; then
  tsc --tsBuildInfoFile .cache/tsconfig.tsbuildinfo && \
  eslint src --max-warnings=0
else
  tsc --tsBuildInfoFile .cache/tsconfig.tsbuildinfo && \
  eslint src --max-warnings=0 --cache --cache-location '.cache/eslint' --fix
fi 
