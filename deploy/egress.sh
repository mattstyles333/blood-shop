#!/bin/sh
# Writes the egress proxy's Caddyfile from EGRESS_HOSTS, then runs it. The proxy takes plain HTTP
# from the server and sends HTTPS to a listed host. A host is named either as the first part of the
# path (http://egress:3128/api.stripe.com/v1/...) or in the Host header, as an HTTP proxy is used.
# Everything else is refused.
#
# A second port, 3129, is for files a shop's staff name by address: GET alone, any host, first part
# of the path. It goes through `gate`, which refuses every address that is not on the public
# internet. Why it failed is in the reply's X-Fetch-Fault, which no fetched host can set.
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
    cat <<'EOF'
:3129 {
	route {
		@file {
			method GET
			path_regexp to ^/([a-z0-9-]+(?:\.[a-z0-9-]+)+)/
		}
		handle @file {
			uri strip_prefix /{re.to.1}
			reverse_proxy {re.to.1}:443 {
				header_up Host {re.to.1}
				header_up -X-Forwarded-For
				header_up -X-Forwarded-Host
				header_up -X-Forwarded-Proto
				header_up -Via
				header_down -X-Fetch-Fault
				transport http {
					tls
					network_proxy url http://gate:3128
					dial_timeout 5s
					response_header_timeout 10s
					compression off
				}
			}
		}
		respond "only GET /<host>/<path>" 403
	}
	handle_errors {
		header X-Fetch-Fault "{err.message}"
		respond 502
	}
}
EOF
} > "$out"
exec caddy run --config "$out" --adapter caddyfile
