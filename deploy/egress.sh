#!/bin/sh
# Writes the egress proxy's Caddyfile from EGRESS_HOSTS, then runs it. The proxy takes plain HTTP
# from the server and sends HTTPS to a listed host. A host is named either as the first part of the
# path (http://egress:3128/api.stripe.com/v1/...) or in the Host header, as an HTTP proxy is used.
# Everything else is refused.
set -eu

out=/tmp/Caddyfile
upstream() {
    printf '\t\treverse_proxy https://%s {\n\t\t\theader_up Host %s\n\t\t}\n' "$1" "$1"
}
{
    printf '{\n\tadmin off\n\tauto_https off\n\tlog default {\n\t\tformat filter {\n\t\t\twrap json\n\t\t\trequest>headers delete\n\t\t\trequest>uri delete\n\t\t}\n\t}\n}\n'
    printf ':3128 {\n\troute {\n'
    i=0
    for host in ${EGRESS_HOSTS:-}; do
        case "$host" in
            *[!a-z0-9.-]*) echo "EGRESS_HOSTS: \"$host\" is not a host name" >&2; exit 2 ;;
        esac
        i=$((i + 1))
        printf '\t\thandle_path /%s/* {\n' "$host"
        upstream "$host"
        printf '\t\t}\n\t\t@h%s host %s\n\t\thandle @h%s {\n' "$i" "$host" "$i"
        upstream "$host"
        printf '\t\t}\n'
    done
    printf '\t\trespond "host not listed in EGRESS_HOSTS" 403\n\t}\n}\n'
} > "$out"
exec caddy run --config "$out" --adapter caddyfile
