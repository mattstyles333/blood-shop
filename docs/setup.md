# Setting up Blood 0.0.19

Blood is pre-alpha and changes without backward compatibility, so use exactly 0.0.19.

## Requirements

- Linux x86-64 or arm64 with glibc 2.27 or newer, or macOS 15 or newer on Apple Silicon.
- Clang 16 or newer. Set `BLOOD_CC` to its path if it is not the default `clang`.
- [prek](https://github.com/j178/prek) for the push hook.

## Install

```sh
curl -fsSLO https://github.com/anomalyco/blood/raw/v0.0.19/tools/install/install.sh
sh install.sh --version 0.0.19
export PATH="$HOME/.blood/bin:$PATH"
blood -V    # blood 0.0.19
```

The toolchain goes in `~/.blood`. The standard library and packages are in the Blood
repository at tag `v0.0.19`; `package.lock` pins the packages this server uses.

## Once per clone

```sh
prek install -t pre-push    # worktrees share the hook
blood pkg fetch
```

Inside a linked worktree, Git older than 2.54 makes prek refuse; use
`prek install -t pre-push --scope repo` there.

The first `blood check` in a new checkout or worktree takes longer than later ones. Do not run
two at once in the same worktree.

## The browser's engine

`src/browser` compiles the pricing engine to WebAssembly. Only that build needs Clang and LLD 23
(Blood's WebAssembly link asks for them); native builds keep the Clang above.

```sh
BLOOD_CC=clang-23 BLOOD_WASM_LD=wasm-ld-23 tools/engine.sh
```

It writes the compressed file into `src/app/engine_file.blood`, so the next
`blood build shop.main` serves it at `/engine/<hash>.wasm`. Do not commit that change:
`git checkout src/app/engine_file.blood`. The image build does the same itself.

## Formatting

Blood 0.0.19 has no formatter (`blood fmt` answers "formatting is not implemented yet"), so the
hook only runs `blood check .`. Indent with four spaces and follow the style of nearby code.
