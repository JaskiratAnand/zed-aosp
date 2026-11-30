/**
 * @file Android system property files (build.prop, prop.default, *.prop)
 * @license MIT
 *
 * Mirrors the format accepted by init's property loader:
 *   # comment                     (only at the start of a line)
 *   import /path/to/file [filter] (load another file, optionally only the
 *                                  keys matching filter, e.g. ro.vendor.*)
 *   key=value                     (whitespace around key and value is trimmed)
 * plus the build-time form used in source trees:
 *   key?=value                    (optional default; resolved by the build
 *                                  before init reads the file)
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

module.exports = grammar({
  name: 'android_prop',

  extras: (_) => [/[ \t\f\r]/],

  rules: {
    source_file: ($) =>
      seq(
        repeat(seq(optional($._statement), $._newline)),
        optional($._statement),
      ),

    _statement: ($) => choice($.comment, $.import_statement, $.property),

    comment: (_) => token(seq('#', /[^\n]*/)),

    // init only treats `import` followed by whitespace as an import, so the
    // keyword token includes the whitespace; `import=1` is a property.
    import_statement: ($) =>
      seq(
        alias(token(seq('import', /[ \t]+/)), 'import'),
        field('path', $.path),
        optional(field('filter', alias($.path, $.filter))),
      ),

    path: (_) => /\S+/,

    property: ($) =>
      seq(
        field('key', $.key),
        field('operator', choice('=', '?=')),
        optional(field('value', $.value)),
      ),

    key: (_) => /[^\s#=?]+/,

    // Everything up to the end of the line, without trailing whitespace.
    // `#` inside a value is not a comment.
    value: (_) => token(prec(1, /[^\s]([^\r\n]*[^\s])?/)),

    _newline: (_) => /\n/,
  },
});
