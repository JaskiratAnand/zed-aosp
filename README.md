# AOSP languages for Zed

Syntax highlighting for Android platform files in [Zed](https://zed.dev).

| Extension | Files |
| --- | --- |
| `android-blueprint` | `*.bp` |
| `hidl` | `*.hal` |
| `android-init` | `*.rc` |
| `android-properties` | `*.prop` |

## Install

In Zed, run `zed: install dev extension` and select a folder under
`extensions/`, e.g. `extensions/hidl`. Repeat for each extension you want.

## Development

```sh
cargo install --locked --debug tree-sitter-cli
make generate   # rebuild the parsers in tree-sitter/
make check      # corpus tests, query validation, grammar pins
```

`--debug` works around a release-build failure of the CLI's QuickJS
dependency on current Rust.

After changing a grammar, commit and push it, then set `rev` in the
extension's `extension.toml` to the new commit. `make check` fails until the
pin matches.

## License

MIT. The Blueprint grammar is
[ambroisie/tree-sitter-bp](https://github.com/ambroisie/tree-sitter-bp) (MIT).
