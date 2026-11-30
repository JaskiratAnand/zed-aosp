/**
 * @file Android system property files (build.prop, default.prop, *.prop)
 * @license MIT
 *
 * Mirrors the format accepted by init's property loader:
 *   # comment             (only at the start of a line)
 *   import /path/to/file  (load another property file)
 *   key=value             (whitespace around key and value is trimmed)
 *   key?=value            (optional: only set if not already defined)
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

    import_statement: ($) => seq('import', field('path', $.path)),

    path: (_) => /[^\s]+/,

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
