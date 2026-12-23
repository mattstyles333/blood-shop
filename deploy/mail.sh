# Sourced by start.sh and upgrade.sh, from deploy/: keeps .env to its owner and checks the
# relay's settings before anything is built or stopped.
[ ! -f .env ] || chmod 600 .env ||
    echo "mail: could not chmod 600 deploy/.env, which holds secrets: ask its owner to" >&2

mail_fail() {
    echo "mail: $1 (see \"Mail\" in docs/operate.md)" >&2
    exit 1
}
# Read once: a Compose that cannot say must stop the script, not pass every check.
settings=$(docker compose config --environment) ||
    mail_fail "cannot read the settings: fix the error above; Compose 2.27.2 or newer is needed"
env_of() { printf '%s\n' "$settings" | sed -n "s/^$1=//p"; }

relay_host=$(env_of RELAY_HOST)
relay_on=
case ",$(env_of COMPOSE_PROFILES)," in *,mail,*) relay_on=yes ;; esac
if [ -n "$relay_host" ]; then
    [ -n "$relay_on" ] || mail_fail "RELAY_HOST is set: also set COMPOSE_PROFILES=mail in deploy/.env"
    case "$relay_host" in *[!A-Za-z0-9.-]*) mail_fail "RELAY_HOST is not a host name" ;; esac
    case "$(env_of RELAY_PORT)" in *[!0-9]*) mail_fail "RELAY_PORT is not a number" ;; esac
    [ -n "$(env_of RELAY_USER)" ] && [ -n "$(env_of RELAY_PASSWORD)" ] ||
        mail_fail "set RELAY_USER and RELAY_PASSWORD in deploy/.env"
fi
if [ -z "$relay_host" ] && [ "$(env_of MAIL_MODE)" = smtp ]; then
    case "$(env_of SMTP_HOST)" in
        '' | relay) mail_fail "MAIL_MODE=smtp but no relay: set RELAY_HOST, your own SMTP_HOST, or another MAIL_MODE" ;;
    esac
fi
case ",$(env_of COMPOSE_PROFILES)," in
    *,dev,*) ;;
    *) [ "$(env_of SMTP_HOST)" != mailpit ] || mail_fail "SMTP_HOST=mailpit needs COMPOSE_PROFILES=dev" ;;
esac

# A container that was made but never started has no health yet.
health_of() { docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "$1"; }

# A server's health once it is decided. A crash loop stays `starting`, so 3 restarts end the wait.
settled() {
    n=0
    while [ "$(health_of "$1")" = starting ] && [ "$n" -lt 120 ] &&
        [ "$(docker inspect -f '{{.RestartCount}}' "$1")" -lt 3 ]; do
        sleep 1
        n=$((n + 1))
    done
    health_of "$1"
}

# Says which services are not well and what their last check said.
report_unhealthy() {
    for id in $(docker compose ps -aq); do
        state=$(docker inspect -f '{{.State.Status}}' "$id")
        [ "$state" = restarting ] || [ "$(health_of "$id")" = unhealthy ] || continue
        why=$(docker inspect -f '{{if .State.Health}}{{range .State.Health.Log}}{{println .Output}}{{end}}{{end}}' "$id" | grep . | tail -n 1)
        [ "$state" != restarting ] || why="keeps restarting; see: docker compose logs"
        [ -n "$why" ] || why="no output; see: docker compose logs"
        echo "  $(docker inspect -f '{{index .Config.Labels "com.docker.compose.service"}}' "$id"): $why" >&2
    done
}
