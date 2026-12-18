#!/usr/bin/env bash
# Pushes the state commit made by a workflow (stories and topics already used), trying again when
# GitHub cannot be reached or another run pushed first. On 2026-12-18 one lost connection failed
# tech-3alhady run 34 after its video was published, so its topic was not recorded.
# PUSH_STATE_WAIT: seconds before the second try, doubled each time (default 10).
set -u
wait=${PUSH_STATE_WAIT:-10}
for try in 1 2 3 4 5; do
  if git pull --rebase --autostash -q origin main && git push -q origin HEAD:main; then
    echo "State saved (try $try)."
    exit 0
  fi
  git rebase --abort 2>/dev/null || true
  if [ "$try" -lt 5 ]; then
    echo "Could not save the state (try $try of 5), trying again in ${wait}s..."
    sleep "$wait"
    wait=$((wait * 2))
  fi
done
echo "::error::The video was published, but its state could not be saved to GitHub."
exit 1
