/**
 * @file HIDL (HAL Interface Definition Language) grammar for tree-sitter
 * @license MIT
 *
 * Follows the grammar documented at
 * https://source.android.com/docs/core/architecture/hidl#grammar, but is
 * deliberately lenient so that partially typed code still highlights well.
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const PREC = {
  conditional: 1,
  logical_or: 2,
  logical_and: 3,
  bitwise_or: 4,
  bitwise_xor: 5,
  bitwise_and: 6,
  equality: 7,
  relational: 8,
  shift: 9,
  additive: 10,
  multiplicative: 11,
  unary: 12,
  array: 13,
};

const PRIMITIVE_TYPES = [
  'bool',
  'int8_t',
  'uint8_t',
  'int16_t',
  'uint16_t',
  'int32_t',
  'uint32_t',
  'int64_t',
  'uint64_t',
  'float',
  'double',
  'string',
  'handle',
  'memory',
  'pointer',
  'death_recipient',
];

const TEMPLATE_TYPES = ['vec', 'bitfield', 'fmq_sync', 'fmq_unsync', 'ref'];

/**
 * @param {RuleOrLiteral} rule
 */
const commaSep1 = (rule) => seq(rule, repeat(seq(',', rule)));

/**
 * @param {RuleOrLiteral} rule
 */
const commaSep = (rule) => optional(commaSep1(rule));

/**
 * @param {RuleOrLiteral} rule
 */
const commaSepTrailing = (rule) => optional(seq(commaSep1(rule), optional(',')));

module.exports = grammar({
  name: 'hidl',

  extras: ($) => [/\s/, $.comment],

  word: ($) => $.identifier,

  conflicts: ($) => [
    // `a.b.c` is a package name when followed by `@1.0`, otherwise a type path.
    [$._package_path, $._type_path],
    // `a ? B : c` (ternary) vs `a ? B:C` (enum value reference).
    [$._type_path, $._expression],
  ],

  rules: {
    source_file: ($) => repeat($._top_level_item),

    _top_level_item: ($) =>
      choice(
        $.package_declaration,
        $.import_declaration,
        $.interface_declaration,
        $._type_declaration,
      ),

    // package android.hardware.light@2.0;
    package_declaration: ($) =>
      seq(
        'package',
        field('name', $.package_name),
        field('version', $.version),
        ';',
      ),

    // import android.hardware.graphics.common@1.0::PixelFormat;
    // import android.hidl.base@1.0;
    import_declaration: ($) =>
      seq('import', field('name', choice($.fq_name, $.type_path)), ';'),

    // interface ILight extends @1.0::ILight { ... };
    interface_declaration: ($) =>
      seq(
        repeat($.annotation),
        'interface',
        field('name', $.identifier),
        optional(seq('extends', field('extends', $._type_name))),
        field('body', $.interface_body),
        optional(';'),
      ),

    interface_body: ($) =>
      seq(
        '{',
        repeat(choice($.method_declaration, $._type_declaration)),
        '}',
      ),

    // @entry oneway setLight(Type type, LightState state) generates (Status status);
    method_declaration: ($) =>
      seq(
        repeat($.annotation),
        optional('oneway'),
        field('name', $.identifier),
        field('parameters', $.parameter_list),
        optional(seq('generates', field('results', $.parameter_list))),
        ';',
      ),

    parameter_list: ($) => seq('(', commaSepTrailing($.parameter), ')'),

    parameter: ($) =>
      seq(
        repeat($.annotation),
        field('type', $._type),
        field('name', $.identifier),
      ),

    _type_declaration: ($) =>
      choice(
        $.struct_declaration,
        $.union_declaration,
        $.safe_union_declaration,
        $.enum_declaration,
        $.typedef_declaration,
      ),

    struct_declaration: ($) => compoundDeclaration($, 'struct'),
    union_declaration: ($) => compoundDeclaration($, 'union'),
    safe_union_declaration: ($) => compoundDeclaration($, 'safe_union'),

    field_list: ($) =>
      seq('{', repeat(choice($.field_declaration, $._type_declaration)), '}'),

    field_declaration: ($) =>
      seq(
        repeat($.annotation),
        field('type', $._type),
        field('name', $.identifier),
        ';',
      ),

    // enum Status : int32_t { SUCCESS, FAILURE = 1 << 2, };
    enum_declaration: ($) =>
      seq(
        repeat($.annotation),
        'enum',
        field('name', $.identifier),
        optional(seq(':', field('base', $._type))),
        field('body', $.enumerator_list),
        optional(';'),
      ),

    enumerator_list: ($) => seq('{', commaSepTrailing($.enumerator), '}'),

    enumerator: ($) =>
      seq(
        repeat($.annotation),
        field('name', $.identifier),
        optional(seq('=', field('value', $._expression))),
      ),

    // typedef bitfield<Usage> UsageBits;
    typedef_declaration: ($) =>
      seq(
        repeat($.annotation),
        'typedef',
        field('type', $._type),
        field('name', $.identifier),
        ';',
      ),

    // Types {{{

    _type: ($) =>
      choice($.primitive_type, $.template_type, $.array_type, $._type_name),

    primitive_type: (_) => choice('interface', ...PRIMITIVE_TYPES),

    // vec<uint8_t>, bitfield<Flags>, fmq_sync<uint32_t>
    template_type: ($) =>
      seq(
        field('name', alias(choice(...TEMPLATE_TYPES), $.template_name)),
        '<',
        field('argument', $._type),
        '>',
      ),

    // uint8_t[16], vec<uint8_t>[2][3]
    array_type: ($) =>
      prec(
        PREC.array,
        seq(field('element', $._type), '[', field('size', $._expression), ']'),
      ),

    _type_name: ($) => choice($.type_path, $.fq_name),

    // Foo, IFoo.Bar
    type_path: ($) => $._type_path,
    _type_path: ($) =>
      choice($.identifier, seq($._type_path, '.', $.identifier)),

    // android.hardware.foo@1.0::IFoo.Bar, @1.0::IFoo, android.hidl.base@1.0
    fq_name: ($) =>
      choice(
        seq(
          optional(field('package', $.package_name)),
          field('version', $.version),
          '::',
          field('name', $.type_path),
        ),
        seq(field('package', $.package_name), field('version', $.version)),
      ),

    package_name: ($) => $._package_path,
    _package_path: ($) =>
      choice($.identifier, seq($._package_path, '.', $.identifier)),

    version: (_) => token(seq('@', /[0-9]+/, '.', /[0-9]+/)),

    // }}}

    // Annotations {{{

    // @export(name="", value_prefix="HAL_PIXEL_FORMAT_")
    // @callflow(next={"*"})
    annotation: ($) =>
      seq(
        '@',
        field('name', $.identifier),
        optional(field('arguments', $.annotation_arguments)),
      ),

    annotation_arguments: ($) =>
      seq(
        '(',
        optional(
          choice(
            $._annotation_value,
            seq(commaSep1($.annotation_argument), optional(',')),
          ),
        ),
        ')',
      ),

    annotation_argument: ($) =>
      seq(
        field('name', $.identifier),
        '=',
        field('value', $._annotation_value),
      ),

    _annotation_value: ($) => choice($._expression, $.annotation_array),

    annotation_array: ($) => seq('{', commaSepTrailing($._annotation_value), '}'),

    // }}}

    // Expressions {{{

    _expression: ($) =>
      choice(
        $.number_literal,
        $.boolean_literal,
        $.string_literal,
        $.char_literal,
        $.identifier,
        $.enum_value,
        $.enum_tag,
        $.parenthesized_expression,
        $.unary_expression,
        $.binary_expression,
        $.conditional_expression,
      ),

    // Status:SUCCESS, IFoo.Mode:FAST, @1.0::Status:OK
    enum_value: ($) =>
      seq(field('type', $._type_name), ':', field('name', $.identifier)),

    // Status#len, Flags#max
    enum_tag: ($) =>
      seq(
        field('type', $._type_name),
        field('tag', alias(token.immediate(/#[A-Za-z_][A-Za-z0-9_]*/), $.tag)),
      ),

    parenthesized_expression: ($) => seq('(', $._expression, ')'),

    conditional_expression: ($) =>
      prec.right(
        PREC.conditional,
        seq(
          field('condition', $._expression),
          '?',
          field('consequence', $._expression),
          ':',
          field('alternative', $._expression),
        ),
      ),

    unary_expression: ($) =>
      prec(
        PREC.unary,
        seq(
          field('operator', choice('-', '+', '~', '!')),
          field('argument', $._expression),
        ),
      ),

    binary_expression: ($) => {
      /** @type {[number, string][]} */
      const table = [
        [PREC.logical_or, '||'],
        [PREC.logical_and, '&&'],
        [PREC.bitwise_or, '|'],
        [PREC.bitwise_xor, '^'],
        [PREC.bitwise_and, '&'],
        [PREC.equality, '=='],
        [PREC.equality, '!='],
        [PREC.relational, '<'],
        [PREC.relational, '<='],
        [PREC.relational, '>'],
        [PREC.relational, '>='],
        [PREC.shift, '<<'],
        [PREC.shift, '>>'],
        [PREC.additive, '+'],
        [PREC.additive, '-'],
        [PREC.multiplicative, '*'],
        [PREC.multiplicative, '/'],
        [PREC.multiplicative, '%'],
      ];
      return choice(
        ...table.map(([precedence, operator]) =>
          prec.left(
            precedence,
            seq(
              field('left', $._expression),
              field('operator', operator),
              field('right', $._expression),
            ),
          ),
        ),
      );
    },

    number_literal: (_) =>
      token(
        seq(
          choice(/0[xX][0-9a-fA-F]+/, /0[bB][01]+/, /[0-9]+(\.[0-9]+)?/),
          optional(/[uUlLfF]+/),
        ),
      ),

    boolean_literal: (_) => choice('true', 'false'),

    string_literal: ($) =>
      seq(
        '"',
        repeat(
          choice(token.immediate(prec(1, /[^"\\\n]+/)), $.escape_sequence),
        ),
        token.immediate('"'),
      ),

    char_literal: ($) =>
      seq(
        "'",
        choice(token.immediate(/[^'\\\n]/), $.escape_sequence),
        token.immediate("'"),
      ),

    escape_sequence: (_) =>
      token.immediate(
        seq(
          '\\',
          choice(
            /[^xu0-7]/,
            /[0-7]{1,3}/,
            /x[0-9a-fA-F]{2}/,
            /u[0-9a-fA-F]{4}/,
          ),
        ),
      ),

    // }}}

    identifier: (_) => /[A-Za-z_][A-Za-z0-9_]*/,

    comment: (_) =>
      token(
        choice(
          seq('//', /[^\n]*/),
          seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
        ),
      ),
  },
});

/**
 * struct/union/safe_union declarations. Nested declarations inside a struct
 * may be followed by a field name (`struct Foo { ... } foo;`).
 *
 * @param {GrammarSymbols<string>} $
 * @param {string} keyword
 */
function compoundDeclaration($, keyword) {
  return seq(
    repeat($.annotation),
    keyword,
    field('name', $.identifier),
    field('body', $.field_list),
    optional(field('declarator', $.identifier)),
    ';',
  );
}

// vim: foldmethod=marker sw=2
