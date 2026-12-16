#!/usr/bin/env bash
# In GitHub Codespaces the installer writes the forwarded https address into .env itself,
# so account creation works from that address with no manual editing. An existing .env
# still naming the local address is pointed at the forwarded address; lines the operator
# already changed are left alone.
set -euo pipefail
root="$(cd "$(dirname "$0")" && pwd)"
src="$root/zeyluna-install.sh"
fail() { echo "FAIL: $*" >&2; exit 1; }

tmp="$(mktemp -d "${TMPDIR:-/tmp}/install-codespaces.XXXXXX")"
trap 'rm -rf "$tmp"' EXIT

mkdir -p "$tmp/bin" "$tmp/cwd"
cat > "$tmp/bin/docker" <<'STUB'
#!/usr/bin/env bash
for a in "$@"; do
  if [[ "$a" == config ]]; then
    cat >/dev/null
    grep -E '^[A-Z_]+=' .env
    exit 0
  fi
done
exit 0
STUB
printf '#!/usr/bin/env bash\nexit 1\n' > "$tmp/bin/curl"
chmod +x "$tmp/bin/docker" "$tmp/bin/curl"
cp "$root/docker-compose.images.yml" "$root/.env.images.example" "$tmp/cwd/"

run_install() {
  (cd "$tmp/cwd" && PATH="$tmp/bin:$PATH" \
    CODESPACE_NAME="my-space" GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN="app.github.dev" \
    bash "$src" --local --prepare-only 2>&1)
}

out="$(run_install)" || fail "first run failed: $out"
host="my-space-5173.app.github.dev"
for name in BETTER_AUTH_URL WEB_ORIGIN API_URL; do
  grep -qx "${name}=https://${host}" "$tmp/cwd/.env" || fail "$name not set to the Codespaces address"
done
grep -qx "ZEYLUNA_HOST=${host}" "$tmp/cwd/.env" || fail "ZEYLUNA_HOST not set to the Codespaces host"
[[ "$out" == *"GitHub Codespaces detected: public address set to https://${host}"* ]] \
  || fail "no Codespaces notice: $out"

# An existing .env still on the local address is updated on rerun.
sed -i.bak \
  -e 's|^BETTER_AUTH_URL=.*|BETTER_AUTH_URL=http://127.0.0.1:5173|' \
  -e 's|^WEB_ORIGIN=.*|WEB_ORIGIN=http://127.0.0.1:5173|' \
  -e 's|^API_URL=.*|API_URL=http://127.0.0.1:5173|' \
  -e 's|^ZEYLUNA_HOST=.*|ZEYLUNA_HOST=localhost|' \
  "$tmp/cwd/.env"
rm -f "$tmp/cwd/.env.bak"
again="$(run_install)" || fail "second run failed: $again"
grep -qx "WEB_ORIGIN=https://${host}" "$tmp/cwd/.env" || fail "existing .env was not updated"
grep -qx "ZEYLUNA_HOST=${host}" "$tmp/cwd/.env" || fail "existing ZEYLUNA_HOST was not updated"

# A line the operator already changed is left exactly as it is.
sed -i.bak 's|^WEB_ORIGIN=.*|WEB_ORIGIN=https://app.example.com|' "$tmp/cwd/.env"
rm -f "$tmp/cwd/.env.bak"
run_install >/dev/null || fail "third run failed"
grep -qx 'WEB_ORIGIN=https://app.example.com' "$tmp/cwd/.env" \
  || fail "operator-set WEB_ORIGIN was overwritten"

echo "OK: Codespaces origin"
