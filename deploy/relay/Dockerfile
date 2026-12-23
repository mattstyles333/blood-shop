# Postfix from Alpine's own packages on the official image: nothing from anybody else.
FROM alpine:3.25@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
RUN apk add --no-cache postfix cyrus-sasl-login ca-certificates && mv /etc/postfix /etc/postfix.dist && mkdir /etc/postfix
