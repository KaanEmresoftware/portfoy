#!/bin/sh
log=$(mktemp)
npm run build > "$log" 2>&1 || { tail -40 "$log"; rm "$log"; exit 1; }
grep -E "^- [0-9]+ (errors|warnings)|\[WARN\]|error ts|warning ts" "$log"
rm "$log"
npx astro dev stop > /dev/null 2>&1
npx astro dev --port 4399 > /dev/null 2>&1 &
until curl -sf http://localhost:4399/ > /dev/null; do node -e 'setTimeout(()=>{},300)'; done
URL=http://localhost:4399/ node scripts/smoke-test.mjs
status=$?
npx astro dev stop > /dev/null 2>&1
exit $status
