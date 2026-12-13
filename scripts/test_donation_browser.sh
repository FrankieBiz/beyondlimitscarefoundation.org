#!/usr/bin/env bash
set -euo pipefail

# Start the site locally, then run this script with the donation page URL.
donate_url=${1:-http://127.0.0.1:8080/donate}
session="donation-regression-$$"
browser() { agent-browser --session "$session" "$@"; }
trap 'browser close >/dev/null' EXIT

browser --allowed-domains 127.0.0.1 open "$donate_url"
browser set viewport 390 844
browser click '.donate-chip-custom'
browser type '#donate-custom-input' '1,250'
browser wait --fn 'new URL(document.querySelector("[data-donate-link]").href).searchParams.get("amount") === "1250"'

browser press Control+a
browser clipboard write '25,50'
browser clipboard paste
browser wait --fn 'document.querySelector("#donate-custom-input").value === "25,50"'
browser wait --fn '(() => {
  const link = document.querySelector("[data-donate-link]");
  return innerWidth === 390 && !link.hasAttribute("href") &&
    link.getAttribute("aria-disabled") === "true" &&
    !document.querySelector("#donate-custom-error").hidden;
})()'

tabs_before=$(browser tab)
browser scrollintoview '[data-donate-link]'
read -r x y <<< "$(browser eval '(() => {
  const { x, y, width, height } = document.querySelector("[data-donate-link]").getBoundingClientRect();
  return [x + width / 2, y + height / 2].join(" ");
})()' | tr -d '"')"
browser mouse move "$x" "$y"
browser mouse down middle
browser mouse up middle
[[ "$(browser tab)" == "$tabs_before" ]]

browser fill '#donate-custom-input' '42.50'
browser wait --fn '(() => {
  const link = document.querySelector("[data-donate-link]");
  return !link.hasAttribute("aria-disabled") && new URL(link.href).searchParams.get("amount") === "42.5";
})()'
echo '390 px donation check passed: middle-click opened no tab and valid entry restored checkout.'
