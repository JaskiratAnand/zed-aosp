/**
 * @file Android init language (.rc) grammar for tree-sitter
 * @license MIT
 *
 * See https://android.googlesource.com/platform/system/core/+/main/init/README.md
 *
 * The language is line oriented: a file is a list of sections (`on`,
 * `service`, `import`, plus `subsystem` for ueventd.rc), and every line that
 * does not start a new section belongs to the section above it. Tokens are
 * separated by whitespace, `"..."` quotes a token, `\` escapes a character
 * and a trailing `\` continues the line. `${prop}` expands a system property.
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// A bare word: anything but whitespace, quotes and `${`. `\x` escapes are
// part of the word. A word may not start with `#`, which starts a comment.
const WORD_CHAR = /[^\s"\\$]|\\[^\r\n]|\$[^{\s]/;
const WORD_START = /[^\s"\\$#]|\\[^\r\n]|\$[^{\s]/;
const WORD = seq(WORD_START, repeat(WORD_CHAR));

module.exports = grammar({
  name: 'android_init',

  extras: ($) => [/[ \t\f\r]/, $.line_continuation, $.comment],

  externals: ($) => [
    // Zero-width token matched at the end of the file, so the last line does
    // not need a trailing newline.
    $._eof,
    // Never produced; marks that the parser is recovering from an error.
    $._error_sentinel,
  ],

  rules: {
    source_file: ($) => repeat($._item),

    _item: ($) =>
      choice(
        $._newline,
        $.import_statement,
        $.action,
        $.service,
        $.subsystem,
        // Free-standing lines, e.g. device permissions in ueventd.rc:
        //   /dev/null 0666 root root
        $.command,
      ),

    // import /init.${ro.hardware}.rc
    import_statement: ($) =>
      seq('import', field('path', $.argument), $._line_end),

    // on property:sys.boot_completed=1 && property:ro.debuggable=1
    //     setprop foo bar
    action: ($) =>
      prec.right(
        seq(
          'on',
          field('triggers', $.trigger_list),
          $._line_end,
          repeat(choice(field('command', $.command), $._newline)),
        ),
      ),

    trigger_list: ($) => seq($._trigger, repeat(seq('&&', $._trigger))),

    _trigger: ($) => choice($.event_trigger, $.property_trigger),

    // early-init, boot, post-fs-data, ...
    event_trigger: (_) => /[A-Za-z0-9_][A-Za-z0-9_.\-]*/,

    // property:sys.boot_completed=1, property:ro.debuggable=*
    property_trigger: ($) =>
      seq(
        'property:',
        field('name', alias(token.immediate(/[^\s=]+/), $.property_name)),
        token.immediate('='),
        optional(
          field('value', alias(token.immediate(/\S+/), $.property_value)),
        ),
      ),

    // service ueventd /system/bin/ueventd --flag
    //     class core
    service: ($) =>
      prec.right(
        seq(
          'service',
          field('name', $.argument),
          optional(
            seq(
              field('path', $.argument),
              repeat(field('argument', $.argument)),
            ),
          ),
          $._line_end,
          repeat(choice(field('option', $.option), $._newline)),
        ),
      ),

    // subsystem adf            (ueventd.rc)
    //     devname uevent_devname
    subsystem: ($) =>
      prec.right(
        seq(
          'subsystem',
          field('name', $.argument),
          $._line_end,
          repeat(choice(field('option', $.option), $._newline)),
        ),
      ),

    // A command inside an `on` section, or a free-standing line.
    command: ($) =>
      seq(
        field('name', alias($.word, $.command_name)),
        repeat(field('argument', $.argument)),
        $._line_end,
      ),

    // An option inside a `service` or `subsystem` section.
    option: ($) =>
      seq(
        field('name', alias($.word, $.option_name)),
        repeat(field('argument', $.argument)),
        $._line_end,
      ),

    // A single whitespace-separated token, which may be made of several
    // adjacent parts: /init.${ro.hardware}.rc, "quoted"${suffix}
    argument: ($) =>
      seq(
        choice($.word, $.expansion, $.string),
        repeat(
          choice(
            alias($._immediate_word, $.word),
            alias($._immediate_expansion, $.expansion),
            alias($._immediate_string, $.string),
          ),
        ),
      ),

    word: (_) => token(WORD),
    _immediate_word: (_) => token.immediate(repeat1(WORD_CHAR)),

    // ${ro.hardware}, ${ro.boot.foo:-default}
    expansion: ($) => expansion($, '${'),
    _immediate_expansion: ($) => expansion($, token.immediate('${')),

    string: ($) => quotedString($, '"'),
    _immediate_string: ($) => quotedString($, token.immediate('"')),

    escape_sequence: (_) => token.immediate(/\\[^\r\n]/),

    line_continuation: (_) => token(seq('\\', /\r?\n/)),

    comment: (_) => token(seq('#', /[^\n]*/)),

    _line_end: ($) => choice($._newline, $._eof),

    _newline: (_) => /\n/,
  },
});

/**
 * @param {GrammarSymbols<string>} $
 * @param {RuleOrLiteral} open
 */
function expansion($, open) {
  return seq(
    open,
    field('name', alias(token.immediate(/[^}:\s]+/), $.property_name)),
    optional(
      seq(
        token.immediate(':-'),
        optional(
          field('default', alias(token.immediate(/[^}\s]+/), $.default_value)),
        ),
      ),
    ),
    token.immediate('}'),
  );
}

/**
 * @param {GrammarSymbols<string>} $
 * @param {RuleOrLiteral} open
 */
function quotedString($, open) {
  return seq(
    open,
    repeat(
      choice(
        token.immediate(prec(1, /[^"\\$\n]+/)),
        token.immediate(/\$[^{"\n]?/),
        $.escape_sequence,
        alias($._immediate_expansion, $.expansion),
      ),
    ),
    token.immediate('"'),
  );
}
