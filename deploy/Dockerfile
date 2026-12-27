# Built from the repository root. x86-64 only.
# The React checkout's two files (tools/checkout-element.sh). Node is in this stage only.
FROM node:22-trixie-slim@sha256:45721e27b64d8e502e2f73c1662ecc4ec1e21da6c750402cbff7b508b4e42298 AS checkout
WORKDIR /src
COPY packages/checkout/package.json packages/checkout/package-lock.json packages/checkout/
RUN npm ci --prefix packages/checkout --ignore-scripts --no-audit --no-fund
COPY packages/checkout packages/checkout
COPY sdk/src sdk/src
COPY tools/checkout-element.sh tools/
RUN tools/checkout-element.sh /out

FROM debian:trixie-slim@sha256:faa19aad47c2bab02ff384beff2e98af8a452d6a089015a639b502e123d48979 AS build
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates clang curl git

# Blood 0.0.24, checked against the release's SHA256SUMS.txt.
ARG BLOOD_SHA256=e17a873659d8efbc8b772a50fdfda5d4caa34918f03d69b7bbc519028aceda94
RUN curl -fsSL -o /tmp/blood.tar.gz https://github.com/anomalyco/blood/releases/download/v0.0.24/blood-0.0.24-linux-x86_64.tar.gz \
    && echo "$BLOOD_SHA256  /tmp/blood.tar.gz" | sha256sum -c - \
    && mkdir -p /opt/blood \
    && tar -xzf /tmp/blood.tar.gz -C /opt/blood

# The CPU the binary is compiled for. Blood's own default is x86-64-v3 (AVX2), which older
# and some virtual servers do not have.
ARG BLOOD_CPU=x86-64-v2
ENV BLOOD_CPU=$BLOOD_CPU

WORKDIR /src
COPY workspace.blood package.blood package.lock ./
COPY packages packages
COPY src/browser/package.blood src/browser/
COPY src/lens/package.blood src/lens/
COPY tools/package.blood tools/
RUN /opt/blood/blood pkg fetch
COPY src src
# The browser's engine, cart.js, configure.js and the admin console, built here so the server and the file it serves are one build. Only this
# step uses Clang and LLD 23 (Blood's WebAssembly link asks for them).
RUN curl -fsSL https://apt.llvm.org/llvm-snapshot.gpg.key -o /etc/apt/trusted.gpg.d/llvm.asc \
    && echo "deb https://apt.llvm.org/trixie/ llvm-toolchain-trixie-23 main" > /etc/apt/sources.list.d/llvm.list \
    && apt-get update && apt-get install -y --no-install-recommends brotli clang-23 lld-23 esbuild
COPY tools tools
COPY admin admin
COPY sdk/src sdk/src
COPY --from=checkout /out /checkout
# One RUN: in a later layer /src has another device and inode, and Blood 0.0.24 then tries to rename its cache for it, which overlayfs refuses (errno 18).
RUN CHECKOUT_UI_DIR=/checkout ESBUILD=esbuild BLOOD=/opt/blood/blood BLOOD_CC=clang-23 BLOOD_WASM_LD=wasm-ld-23 tools/engine.sh \
    && /opt/blood/blood build shop.main -o /out/bloodshop

FROM debian:trixie-slim@sha256:faa19aad47c2bab02ff384beff2e98af8a452d6a089015a639b502e123d48979
LABEL org.opencontainers.image.title="Blood Shop" org.opencontainers.image.licenses="MIT" \
    org.opencontainers.image.source="https://github.com/mattstyles333/blood-shop"
COPY LICENSE NOTICE /app/
COPY licenses /app/licenses
COPY --from=build /out/bloodshop /app/bloodshop
COPY migrations /app/migrations
COPY --chmod=755 deploy/shop.sh /app/shop
# Big blocks go back to the system when freed. Without this glibc keeps an upload's buffers in
# each worker's arena and the app passes its memory limit.
ENV MALLOC_MMAP_THRESHOLD_=1048576
ENV MIGRATIONS_DIR=/app/migrations
# The server does not start without both engine files, each matching its hash.
ENV ENGINE_REQUIRED=true
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["/app/shop"]
CMD ["serve"]
