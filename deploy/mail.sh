# Sourced by start.sh and upgrade.sh, from deploy/: keeps .env to its owner and checks the
# relay's settings before anything is built or stopped.
[ ! -f .env ] || chmod 600 .env

env_of() { docker compose config --environment | sed -n "s/^$1=//p"; }
mail_fail() {
    echo "mail: $1 (see \"Mail\" in docs/operate.md)" >&2
    exit 1
}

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
