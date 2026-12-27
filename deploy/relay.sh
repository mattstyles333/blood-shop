#!/bin/sh
# The mail relay: takes mail from the server alone and hands it to your provider over TLS with a
# verified certificate and your login. It never sends in plain text. Then keeps its queue clean.
set -eu

# The healthcheck, `relay.sh check`: listening, and no mail waits longer than 5 minutes, which
# is before a sign-in mail is swept, and none was dropped unsent in the last hour. A mail whose
# recipient the provider says does not exist is left out of both: it says nothing about the relay.
DEAD='said: 5[0-9][0-9][ -]5\.(1\.(1|2|3|6|10)|2\.1)[^0-9].*in reply to RCPT TO'
if [ "${1:-}" = check ]; then
    [ -n "${RELAY_HOST:-}" ] || exit 0
    netstat -lnt | grep -q ':25 ' || { echo "not listening"; exit 1; }
    old=$(($(date +%s) - 300))
    stuck=$(postqueue -j |
        grep -Ev "$DEAD" |
        sed -n 's/.*"arrival_time": \([0-9]*\),.*/\1/p' |
        awk -v old="$old" '$1 < old' | wc -l)
    [ "$stuck" -eq 0 ] || { echo "$stuck mail(s) waiting over 5 minutes: see postqueue -p"; exit 1; }
    [ -z "$(find /tmp/dropped -mmin -60 2>/dev/null)" ] ||
        { echo "a sign-in mail was dropped unsent in the last hour: see the log"; exit 1; }
    exit 0
fi

fail() {
    echo "relay: $1" >&2
    exit 2
}
host=${RELAY_HOST:-}
port=${RELAY_PORT:-587}
# Without a provider there is nothing to do: taking RELAY_HOST out stops the relay. What waits
# in its queue stays there.
if [ -z "$host" ]; then
    echo "relay: off, RELAY_HOST is not set"
    exec sleep 2147483647
fi
case "$host" in *[!A-Za-z0-9.-]*) fail "RELAY_HOST is not a host name" ;; esac
case "$port" in *[!0-9]*) fail "RELAY_PORT is not a number" ;; esac
[ -n "${RELAY_USER:-}" ] && [ -n "${RELAY_PASSWORD:-}" ] || fail "set RELAY_USER and RELAY_PASSWORD in deploy/.env"

cp -a /etc/postfix.dist/. /etc/postfix/
umask 077
printf '[%s]:%s %s:%s\n' "$host" "$port" "$RELAY_USER" "$RELAY_PASSWORD" > /etc/postfix/sasl_passwd
umask 022

# Listen on one address only, and take mail from one network only.
network=${RELAY_NETWORK:-}
if [ -n "$network" ]; then
    # Outside Compose, where no name or gateway of Docker exists: the network is named, and the
    # relay listens on its own address. Every host of that network may send.
    printf '%s\n' "$network" | grep -Eq '^([0-9]{1,3}\.){3}[0-9]{1,3}/([89]|[12][0-9]|3[0-2])$' ||
        fail "RELAY_NETWORK is not an IPv4 network such as 10.0.0.0/16"
    inside=$(ip -o -4 addr show scope global | awk '{ split($4, a, "/"); print a[1]; exit }')
    [ -n "$inside" ] || fail "no network address to listen on"
    allowed=$network
else
    inside=$(getent hosts relay-inside | awk '{ print $1; exit }')
    cidr=$(ip -o -4 addr show | awk -v ip="$inside" '{ split($4, a, "/"); if (a[1] == ip) print $4 }')
    [ -n "$cidr" ] || fail "cannot tell which network the server is on"
    eval "$(ipcalc -n -p "$cidr")"
    # Docker gives the host the network's first address: processes on the host may not send.
    gateway="${NETWORK%.*}.$((${NETWORK##*.} + 1))"
    allowed="!$gateway, $NETWORK/$PREFIX"
fi

name=${MAIL_FROM:-}
name=${name##*@}
case "$name" in *.*) ;; *) name=relay.localdomain ;; esac
wrapper=no
[ "$port" != 465 ] || wrapper=yes

postconf -e \
    "compatibility_level = 3.11" \
    "maillog_file = /dev/stdout" \
    "myhostname = $name" \
    "mydestination =" \
    "local_recipient_maps =" \
    "local_transport = error:no local delivery" \
    "alias_maps =" \
    "alias_database =" \
    "inet_protocols = ipv4" \
    "inet_interfaces = $inside" \
    "smtp_bind_address = 0.0.0.0" \
    "mynetworks = $allowed" \
    "smtpd_relay_restrictions = permit_mynetworks, reject" \
    "smtpd_recipient_restrictions = permit_mynetworks, reject" \
    "relayhost = [$host]:$port" \
    "smtp_tls_security_level = secure" \
    "smtp_tls_secure_cert_match = nexthop" \
    "smtp_tls_CAfile = /etc/ssl/certs/ca-certificates.crt" \
    "smtp_tls_mandatory_protocols = >=TLSv1.2" \
    "soft_bounce = yes" \
    "smtp_tls_wrappermode = $wrapper" \
    "smtp_tls_loglevel = 1" \
    "smtp_sasl_auth_enable = yes" \
    "smtp_sasl_password_maps = texthash:/etc/postfix/sasl_passwd" \
    "smtp_sasl_security_options = noanonymous" \
    "smtp_sasl_tls_security_options = noanonymous" \
    "maximal_queue_lifetime = 3d" \
    "bounce_queue_lifetime = 1d" \
    "delay_warning_time = 0" \
    "queue_run_delay = 60s" \
    "minimal_backoff_time = 60s" \
    "maximal_backoff_time = 1h" \
    "bounce_size_limit = 1" \
    "notify_classes =" \
    "default_process_limit = 20"

# A sign-in mail holds a code that works for 10 minutes: after that it is thrown away, not sent.
# The server gives these, and only these, a Message-ID that starts with `s` and a digit.
# `sweep mark` also notes that one was dropped unsent, which the healthcheck reports.
sweep() {
    old=$(($(date +%s) - 600))
    queue=$(postqueue -j) || return 1
    printf '%s\n' "$queue" |
        sed -n 's/.*"queue_id": "\([^"]*\)", "arrival_time": \([0-9]*\),.*/\1 \2/p' |
        while read -r id at; do
            [ "$at" -le "$old" ] || continue
            if postcat -hq "$id" 2>/dev/null | grep -qi '^Message-ID: <s[0-9]'; then
                if [ "${1:-}" = mark ] &&
                    ! printf '%s\n' "$queue" | grep -F "\"queue_id\": \"$id\"" | grep -Eq "$DEAD"; then
                    touch /tmp/dropped
                fi
                postsuper -d "$id"
            fi
        done
}

# Before anything is delivered: codes that died while the relay was stopped are thrown away.
sweep || echo "relay: could not look through the queue" >&2

postfix start-fg &
server=$!
trap 'postfix stop; wait "$server"; exit 0' TERM INT
while kill -0 "$server" 2>/dev/null; do
    sleep 60 &
    wait $!
    sweep mark || echo "relay: could not look through the queue" >&2
done
wait "$server"
