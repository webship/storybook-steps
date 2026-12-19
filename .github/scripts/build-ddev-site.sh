#!/usr/bin/env bash
# Builds the component workshop the suite runs against: the test workshop of
# this pack (site/: four components of our own with their stories, play
# functions and docs, and a docs page of its own) on a pinned release of the
# workshop tool, with its docs and accessibility addons.
#
# By default in a DDEV project of type generic (no database container), Node.js
# 24 in the web container, built as a static build (`storybook build`) and
# served by the small static server of the pack (site/serve.mjs) as a daemon of
# the web container at https://<PROJECT_NAME>.ddev.site. MODE=dev serves the
# development server instead. SERVE=host does the same with the Node.js of this
# machine, on http://127.0.0.1:<PORT>, with no container at all.
#
# Settings (environment variables, all optional):
#   PROJECT_NAME       the DDEV project name                            (default storybooksteps)
#   SITE_DIR           the project folder                               (default a new temporary folder)
#   STORYBOOK_VERSION  the release of the workshop tool and its addons  (default 11.0.7)
#   MODE               static: a static build; dev: the development server   (default static)
#   SERVE              ddev, or host: Node.js on this machine           (default ddev)
#   PORT               the port on this machine when SERVE=host         (default 6006)
#   MEMORY_LIMIT       the memory cap of the web container              (default 1g)
#   START_LOCK         a lock file held (flock) while the project starts, on a machine where other
#                      builds start projects too                      (default none)
#   COUNTS_ONLY        1: build nothing; print what the workshop holds (its story index), to compare runs
#
# A workshop has no accounts and no data: the suite only reads it. Nothing is
# installed that the workshop does not bring: no hosted service, no account at
# any vendor, telemetry off.
set -euo pipefail

PROJECT_NAME="${PROJECT_NAME:-storybooksteps}"
STORYBOOK_VERSION="${STORYBOOK_VERSION:-11.0.7}"
MODE="${MODE:-static}"
SERVE="${SERVE:-ddev}"
PORT="${PORT:-6006}"
MEMORY_LIMIT="${MEMORY_LIMIT:-1g}"
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
SITE_DIR="${SITE_DIR:-$(mktemp -d)}"

case "$MODE" in static|dev) ;; *) echo "MODE is static or dev, not $MODE." >&2; exit 1 ;; esac
case "$SERVE" in ddev|host) ;; *) echo "SERVE is ddev or host, not $SERVE." >&2; exit 1 ;; esac
if [ "$SERVE" = host ]; then
  SITE_URL="http://127.0.0.1:${PORT}"
  INDEX_URL="$SITE_URL/index.json"
else
  SITE_URL="https://${PROJECT_NAME}.ddev.site"
  INDEX_URL="http://127.0.0.1:6006/index.json"
fi

mkdir -p "$SITE_DIR"
SITE_DIR="$(cd "$SITE_DIR" && pwd)"
cd "$SITE_DIR"

# A command where the workshop is built: in the web container (stdin closed:
# an open stdin pipe keeps some tools waiting), or here.
run() {
  if [ "$SERVE" = host ]; then
    (cd "$SITE_DIR" && bash -c "$1") </dev/null
  else
    ddev exec "cd /var/www/html && $1" </dev/null
  fi
}

# Wait until the workshop answers its story index.
wait_for_workshop() {
  local attempt
  for attempt in $(seq 1 120); do
    if run "curl -fsS -o /dev/null $INDEX_URL" >/dev/null 2>&1; then
      return 0
    fi
    sleep 2
  done
  echo "The workshop did not answer at $INDEX_URL." >&2
  if [ "$SERVE" = host ]; then tail -40 "$SITE_DIR/workshop.log" >&2 || true; else ddev logs -s web --tail 40 </dev/null >&2 || true; fi
  return 1
}

if [ "${COUNTS_ONLY:-}" = "1" ]; then
  run "curl -fsS $INDEX_URL" \
    | node -e 'let s="";process.stdin.on("data",(d)=>s+=d).on("end",()=>{const e=Object.values(JSON.parse(s).entries);for(const x of e)console.log(`${x.type} ${x.id}`);console.log(`total ${e.length}`);});'
  exit 0
fi

# The workshop: the test workshop of this pack, with the workshop tool and its
# addons pinned to one release.
rm -rf .storybook src
tar -C "$REPO_DIR/site" --exclude=./node_modules --exclude=./storybook-static --exclude=./workshop.log --exclude=./workshop.pid -cf - . | tar -xf -
rm -rf node_modules storybook-static
node -e '
  const fs = require("fs");
  const v = process.argv[1];
  const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
  let changed = false;
  for (const name of Object.keys(pkg.devDependencies)) {
    if ((name === "storybook" || name.startsWith("@storybook/")) && pkg.devDependencies[name] !== v) {
      pkg.devDependencies[name] = v;
      changed = true;
    }
  }
  fs.writeFileSync("package.json", JSON.stringify(pkg, null, 2) + "\n");
  // The lock file holds the default release: another release resolves afresh.
  if (changed) fs.rmSync("package-lock.json", { force: true });
' "$STORYBOOK_VERSION"

if [ "$SERVE" = ddev ]; then
  # A project of this name somewhere else is somebody else's: never touch it.
  if ddev describe "$PROJECT_NAME" -j </dev/null >/dev/null 2>&1; then
    EXISTING="$(ddev describe "$PROJECT_NAME" -j </dev/null 2>/dev/null | python3 -c "import json,sys; print(json.load(sys.stdin)['raw']['approot'])" || true)"
    if [ -n "$EXISTING" ] && [ "$EXISTING" != "$SITE_DIR" ]; then
      echo "A DDEV project named $PROJECT_NAME already lives at $EXISTING. Choose another PROJECT_NAME, or delete that project first." >&2
      exit 1
    fi
  fi
  # A generic project with no database container: the router sends ports 80
  # and 443 of the project's address to the workshop's server on port 6006.
  ddev config --project-type=generic --webserver-type=generic --docroot="" --project-name="$PROJECT_NAME" \
    --nodejs-version=24 --omit-containers=db </dev/null
  cat > .ddev/workshop-serve.sh <<EOF
#!/usr/bin/env bash
# Serves the workshop on port 6006: the static build with the pack's static
# server, or the development server. It waits for the build rather than fail.
cd /var/www/html && [ -d node_modules/storybook ] || { sleep 5; exit 1; }
if [ "$MODE" = dev ]; then
  exec node_modules/.bin/storybook dev --port 6006 --host 0.0.0.0 --no-open --ci --disable-telemetry
fi
[ -f storybook-static/index.html ] || { sleep 5; exit 1; }
export PORT=6006 HOST=0.0.0.0 ROOT=/var/www/html/storybook-static
exec node serve.mjs
EOF
  chmod +x .ddev/workshop-serve.sh
  cat > .ddev/config.storybook.yaml <<'EOF'
# The component workshop in this project. The web container serves no files of
# its own: the router sends ports 80 and 443 of the project's address to the
# workshop's server on port 6006, which the web container runs as a daemon.
web_extra_exposed_ports:
  - name: workshop
    container_port: 6006
    http_port: 80
    https_port: 443
web_extra_daemons:
  - name: workshop
    command: "bash /var/www/html/.ddev/workshop-serve.sh"
    directory: /var/www/html
EOF
  # A memory cap, so a build on a shared machine never takes more than its share.
  cat > .ddev/docker-compose.memory.yaml <<EOF
services:
  web:
    mem_limit: ${MEMORY_LIMIT}
EOF
  if [ -n "${START_LOCK:-}" ]; then
    flock -x "$START_LOCK" ddev start -y </dev/null
  else
    ddev start -y </dev/null
  fi
fi

run "npm install --no-audit --no-fund"
if [ "$MODE" = static ]; then
  run "npx storybook build --output-dir storybook-static --quiet --disable-telemetry"
fi

if [ "$SERVE" = ddev ]; then
  ddev exec "supervisorctl restart webextradaemons:workshop >/dev/null 2>&1; true" </dev/null
else
  # Node.js on this machine: the server runs on after this script, its process id in workshop.pid.
  if [ -f workshop.pid ] && kill -0 "$(cat workshop.pid)" 2>/dev/null; then kill "$(cat workshop.pid)"; fi
  if [ "$MODE" = dev ]; then
    nohup node_modules/.bin/storybook dev --port "$PORT" --host 127.0.0.1 --no-open --ci --disable-telemetry > workshop.log 2>&1 </dev/null &
  else
    PORT="$PORT" HOST=127.0.0.1 ROOT="$SITE_DIR/storybook-static" nohup node serve.mjs > workshop.log 2>&1 </dev/null &
  fi
  echo $! > workshop.pid
fi
wait_for_workshop

if [ -n "${GITHUB_ENV:-}" ]; then
  echo "LAUNCH_URL=$SITE_URL" >> "$GITHUB_ENV"
fi
echo "Built the workshop on the release ${STORYBOOK_VERSION} (${MODE}) at $SITE_URL"
