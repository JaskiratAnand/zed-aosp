/**
 * @file Android init language (.rc) grammar for tree-sitter
 * @license MIT
 *
 * See https://android.googlesource.com/platform/system/core/+/main/init/README.md
 *
 * The language is line oriented: a file is a list of sections (`on`,
 * `service`, `import`, plus `subsystem` and `driver` for ueventd.rc), and
 * every line that does not start a new section belongs to the section above
 * it, except ueventd.rc's device permission lines (`/dev/...`, `/sys/...`),
 * which end the current section. Tokens are
 * separated by whitespace and `${prop}` expands a system property. Outside
 * quotes `\` escapes a character and a trailing `\` continues the line;
 * inside `"..."` everything is literal. Unlike init, a quoted string may not
 * span lines here, so an unclosed quote only affects its own line.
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

  rules: {
    source_file: ($) => repeat($._item),

    _item: ($) =>
      choice(
        $._newline,
        $.import_statement,
        $.action,
        $.service,
        $.subsystem,
        $.permission,
        // Lenient fallback for any other free-standing line.
        $.command,
      ),

    // import /init.${ro.hardware}.rc
    import_statement: ($) =>
      seq('import', field('path', $.argument), $._newline),

    // on property:sys.boot_completed=1 && property:ro.debuggable=1
    //     setprop foo bar
    action: ($) =>
      prec.right(
        seq(
          'on',
          field('triggers', $.trigger_list),
          $._newline,
          repeat(choice(field('command', $.command), $._newline)),
        ),
      ),

    trigger_list: ($) => seq($._trigger, repeat(seq('&&', $._trigger))),

    _trigger: ($) => choice($.event_trigger, $.property_trigger, $.string),

    // early-init, boot, post-fs-data, ...
    event_trigger: (_) => /[A-Za-z0-9_][A-Za-z0-9_.\-]*/,

    // property:sys.boot_completed=1, property:ro.debuggable=*
    property_trigger: ($) =>
      seq(
        'property:',
        field('name', alias(token.immediate(/[^\s=]+/), $.property_name)),
        token.immediate('='),
        optional(field('value', $.property_value)),
      ),

    // 1, *, "two words", foo"bar"
    property_value: ($) =>
      repeat1(
        choice(
          token.immediate(/([^\s"\\]|\\[^\r\n])+/),
          alias($._immediate_string, $.string),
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
          $._newline,
          repeat(choice(field('option', $.option), $._newline)),
        ),
      ),

    // subsystem adf            (ueventd.rc; `driver` sections use the same
    //     devname uevent_devname   options)
    subsystem: ($) =>
      prec.right(
        seq(
          choice('subsystem', 'driver'),
          field('name', $.argument),
          $._newline,
          repeat(choice(field('option', $.option), $._newline)),
        ),
      ),

    // ueventd.rc device permissions:
    //   /dev/null 0666 root root
    //   /sys/devices/virtual/input/input*   enable  0660  root  input
    permission: ($) =>
      seq(
        field('path', alias($._permission_path, $.path)),
        repeat(field('argument', $.argument)),
        $._newline,
      ),

    // A word starting with `/` at the start of a line. Higher precedence than
    // `word`, so that it ends a preceding `subsystem` section.
    _permission_path: (_) => token(prec(1, seq('/', repeat(WORD_CHAR)))),

    // A command inside an `on` section, or a free-standing line.
    command: ($) =>
      seq(
        field('name', alias($.word, $.command_name)),
        repeat(field('argument', $.argument)),
        $._newline,
      ),

    // An option inside a `service` or `subsystem` section.
    option: ($) =>
      seq(
        field('name', alias($.word, $.option_name)),
        repeat(field('argument', $.argument)),
        $._newline,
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

    line_continuation: (_) => token(seq('\\', /\r?\n/)),

    comment: (_) => token(seq('#', /[^\n]*/)),

    // Every line ends with a newline. When the last line of a file has none,
    // tree-sitter recovers by inserting a missing newline, which does not
    // affect highlighting.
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
        token.immediate(prec(1, /[^"$\n]+/)),
        token.immediate(/\$[^{"\n]?/),
        alias($._immediate_expansion, $.expansion),
      ),
    ),
    token.immediate('"'),
  );
}
