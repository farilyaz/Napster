export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const DEFAULT_DOWNLOAD_BASE_URL = "https://downloads.nap-code.com/nap-cli";

export async function GET() {
    const downloadBaseUrl = normalizeBaseUrl(process.env.NAP_CLI_DOWNLOAD_BASE_URL || DEFAULT_DOWNLOAD_BASE_URL);
    const defaultVersion = (process.env.NAP_CLI_INSTALL_VERSION || "latest").trim() || "latest";

    return new Response(installerScript(downloadBaseUrl, defaultVersion), {
        headers: {
            "Content-Type": "text/x-shellscript; charset=utf-8",
            "Cache-Control": "no-store, max-age=0",
            Pragma: "no-cache",
            "X-Content-Type-Options": "nosniff",
        },
    });
}

export async function HEAD() {
    return new Response(null, {
        headers: {
            "Content-Type": "text/x-shellscript; charset=utf-8",
            "Cache-Control": "no-store, max-age=0",
            Pragma: "no-cache",
            "X-Content-Type-Options": "nosniff",
        },
    });
}

function normalizeBaseUrl(value: string) {
    return value.trim().replace(/\/+$/, "");
}

function installerScript(downloadBaseUrl: string, defaultVersion: string) {
    return `#!/usr/bin/env sh
set -eu

APP_NAME="nap"
DEFAULT_VERSION="${escapeShellDoubleQuoted(defaultVersion)}"
DOWNLOAD_BASE_URL="\${NAP_DOWNLOAD_BASE_URL:-${escapeShellDoubleQuoted(downloadBaseUrl)}}"
VERSION="\${NAP_VERSION:-$DEFAULT_VERSION}"
INSTALL_DIR="\${NAP_INSTALL_DIR:-/usr/local/bin}"

say() {
  printf '%s\\n' "$1"
}

fail() {
  printf 'nap install: %s\\n' "$1" >&2
  exit 1
}

need_cmd() {
  command -v "$1" >/dev/null 2>&1 || fail "missing required command: $1"
}

detect_platform() {
  os="$(uname -s | tr '[:upper:]' '[:lower:]')"
  arch="$(uname -m)"

  case "$os" in
    darwin) platform="darwin" ;;
    linux) platform="linux" ;;
    *) fail "unsupported operating system: $os" ;;
  esac

  case "$arch" in
    arm64|aarch64) arch="arm64" ;;
    x86_64|amd64) arch="x64" ;;
    *) fail "unsupported CPU architecture: $arch" ;;
  esac

  printf '%s-%s' "$platform" "$arch"
}

download() {
  url="$1"
  output="$2"

  if command -v curl >/dev/null 2>&1; then
    curl -fL --retry 3 --retry-delay 1 --connect-timeout 20 "$url" -o "$output"
    return
  fi

  if command -v wget >/dev/null 2>&1; then
    wget -O "$output" "$url"
    return
  fi

  fail "curl or wget is required to download Nap"
}

verify_checksum() {
  archive_path="$1"
  checksum_path="$2"

  [ -s "$checksum_path" ] || return 0

  expected="$(awk '{print $1}' "$checksum_path")"
  [ -n "$expected" ] || return 0

  if command -v sha256sum >/dev/null 2>&1; then
    actual="$(sha256sum "$archive_path" | awk '{print $1}')"
  elif command -v shasum >/dev/null 2>&1; then
    actual="$(shasum -a 256 "$archive_path" | awk '{print $1}')"
  else
    say "Skipping checksum verification because sha256sum or shasum was not found."
    return 0
  fi

  [ "$actual" = "$expected" ] || fail "checksum verification failed"
  say "Checksum verified."
}

install_binary() {
  src="$1"
  dest="$2"

  mkdir -p "$(dirname "$dest")"

  if [ -w "$(dirname "$dest")" ]; then
    cp "$src" "$dest"
    chmod 0755 "$dest"
    return
  fi

  if command -v sudo >/dev/null 2>&1; then
    sudo mkdir -p "$(dirname "$dest")"
    sudo cp "$src" "$dest"
    sudo chmod 0755 "$dest"
    return
  fi

  fail "cannot write to $dest. Set NAP_INSTALL_DIR to a writable directory."
}

main() {
  need_cmd uname
  need_cmd tr
  need_cmd tar

  target="$(detect_platform)"
  archive="nap-$target.tar.gz"
  url="$DOWNLOAD_BASE_URL/$VERSION/$archive"
  tmp_dir="$(mktemp -d 2>/dev/null || mktemp -d -t nap-install)"

  cleanup() {
    rm -rf "$tmp_dir"
  }
  trap cleanup EXIT INT TERM

  say "Installing Nap CLI for $target..."
  say "Downloading $url"

  download "$url" "$tmp_dir/$archive"
  if download "$url.sha256" "$tmp_dir/$archive.sha256" >/dev/null 2>&1; then
    verify_checksum "$tmp_dir/$archive" "$tmp_dir/$archive.sha256"
  else
    say "No checksum file found. Continuing without checksum verification."
  fi
  tar -xzf "$tmp_dir/$archive" -C "$tmp_dir"

  if [ -f "$tmp_dir/nap" ]; then
    binary="$tmp_dir/nap"
  elif [ -f "$tmp_dir/bin/nap" ]; then
    binary="$tmp_dir/bin/nap"
  else
    binary="$(find "$tmp_dir" -type f -name nap -perm -u+x 2>/dev/null | head -n 1 || true)"
  fi

  [ -n "$binary" ] || fail "downloaded archive did not contain a nap binary"

  install_binary "$binary" "$INSTALL_DIR/nap"

  say "Nap installed to $INSTALL_DIR/nap"

  if command -v "$INSTALL_DIR/nap" >/dev/null 2>&1; then
    "$INSTALL_DIR/nap" --version || true
  elif command -v nap >/dev/null 2>&1; then
    nap --version || true
  else
    say "Add $INSTALL_DIR to your PATH if the nap command is not found."
  fi
}

main "$@"
`;
}

function escapeShellDoubleQuoted(value: string) {
    return value.replace(/\\/g, "\\\\").replace(/"/g, "\\\"").replace(/\$/g, "\\$").replace(/`/g, "\\`");
}
