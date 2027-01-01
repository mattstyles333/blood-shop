# Setting up Blood 0.0.30

Blood is pre-alpha and changes without backward compatibility, so use exactly 0.0.30.
The `toolchain` line in `workspace.blood` pins it: another installed `blood` hands over to 0.0.30 in this
repository. `package.lock` belongs to the same version.

## Requirements

- Linux x86-64 or arm64 with glibc 2.27 or newer, or macOS 15 or newer on Apple Silicon.
- Clang 16 or newer on x86-64, or Clang 18 or newer (Apple Clang 17 or newer on macOS) on
  arm64. Set `BLOOD_CC` to its path if it is not the default `clang`.
- [prek](https://github.com/j178/prek) for the push hook.
- [Bandage](https://github.com/anveld-dev/bandage/releases/tag/v0.3.0) v0.3.0 for the fast
  structural push hook (`bandage .` and `bandage lint .`).

## Install

```sh
curl -fsSLO https://github.com/anomalyco/blood/raw/v0.0.30/tools/install/install.sh
sh install.sh --version 0.0.30
export PATH="$HOME/.blood/bin:$PATH"
blood -V    # blood 0.0.30
```

The toolchain goes in `~/.blood`. The standard library and packages are in the Blood
repository at tag `v0.0.30`; `package.lock` pins the packages this server uses. `blood pkg fetch`
also downloads the pinned AWS-LC and Argon2 native archives, so an offline build has them.

## Once per clone

```sh
prek install -t pre-push    # worktrees share the hook
blood pkg fetch
```

Every push runs `blood check .` and the quick checks. `blood test`, `tools/generate.sh --check` and
`tools/budget.sh` are slow (`tools/slow.sh`): where a `hook-run` command is installed, a push of a
branch leaves them to run once, on the joined release.
Without `hook-run` they run on each push. `prek run --hook-stage pre-push --all-files` runs everything.

Inside a linked worktree, Git older than 2.54 makes prek refuse; use
`prek install -t pre-push --scope repo` there.

The first `blood check` in a new checkout or worktree takes longer than later ones. Do not run
two at once in the same worktree.

## The browser's apps

The drop-in cart (`packages/cart/app`, built from `src/browser`) and the drop-in configurator
(`src/lens`) are compiled to WebAssembly. Only that build needs Clang and LLD 23 (Blood's
WebAssembly link asks for them); native builds keep the Clang above.

```sh
BLOOD_CC=clang-23 BLOOD_WASM_LD=wasm-ld-23 tools/engine.sh
```

It writes both compressed files into `src/built/engine_file.blood`, so the next
`blood build shop.main` serves them at `/engine/<hash>.wasm` and names them in `store.get.engine`.
The same run builds `cart.js` and `configure.js`, which the server then serves; it also needs the
SDK's esbuild (installed on first use) or another named by `ESBUILD`.
Do not commit that change: `git checkout src/built/engine_file.blood`. The image build does the
same itself and sets `ENGINE_REQUIRED=true`, so the server does not start without both files.

Compressed, `drawer` may take 255,000 bytes and `form` 165,094. The `engine-budget` push hook
(`tools/budget.sh`) fails when one is larger; it needs the same Clang and LLD 23.

## Trying the drop-in cart

After `tools/engine.sh` and a build, with a migrated database and the server running:

```sh
key=$(examples/cart/seed.sh ./bloodshop http://127.0.0.1:8080)
python3 -m http.server 8081 -d examples/cart
# open http://127.0.0.1:8081/?shop=http://127.0.0.1:8080&key=$key
```

## Formatting

Blood 0.0.30 has no formatter (`blood fmt` answers "formatting is not implemented yet"), so the
hook only runs `blood check .`. Indent with four spaces and follow the style of nearby code.
