; Captures are written so that no node gets two different captures, which
; keeps the result independent of pattern precedence.

; Comments

((comment) @comment
  (#not-match? @comment "^/\\*\\*[^/]"))

((comment) @comment.doc
  (#match? @comment.doc "^/\\*\\*[^/]"))

; Keywords

[
  "package"
  "import"
  "extends"
  "typedef"
  "oneway"
  "generates"
] @keyword

(interface_declaration
  "interface" @keyword)

(compound_declaration
  kind: _ @keyword)

(enum_declaration
  "enum" @keyword)

; Packages and versions: android.hardware.light@2.0

(package_name
  (identifier) @namespace)

(version) @number

; Types

(primitive_type) @type.builtin

(template_type
  name: (template_name) @type.builtin)

(type_path
  (identifier) @type)

(interface_declaration
  name: (identifier) @type)

(compound_declaration
  name: (identifier) @type)

(enum_declaration
  name: (identifier) @type)

(typedef_declaration
  name: (identifier) @type)

; Methods, parameters and fields

(method_declaration
  name: (identifier) @function)

(parameter
  name: (identifier) @variable.parameter)

(field_declaration
  name: (identifier) @property)

(compound_declaration
  declarator: (identifier) @property)

(enum_declaration
  declarator: (identifier) @property)

; Enumerators and constant expressions

(enumerator
  name: (identifier) @constant)

(enumerator
  value: (identifier) @constant)

(enum_value
  name: (identifier) @constant)

(enum_tag
  tag: (tag) @constant.builtin)

(binary_expression
  (identifier) @constant)

(unary_expression
  argument: (identifier) @constant)

(conditional_expression
  (identifier) @constant)

(parenthesized_expression
  (identifier) @constant)

(array_type
  size: (identifier) @constant)

; Annotations: @export(name="", value_prefix="HAL_")

(annotation
  "@" @attribute
  name: (identifier) @attribute)

(annotation_argument
  name: (identifier) @property)

(annotation_argument
  value: (identifier) @constant)

(annotation_arguments
  (identifier) @constant)

(annotation_array
  (identifier) @constant)

; Literals

(number_literal) @number

(boolean_literal) @boolean

[
  (string_literal)
  (char_literal)
] @string

(escape_sequence) @string.escape

; Operators and punctuation

(binary_expression
  operator: _ @operator)

(unary_expression
  operator: _ @operator)

(conditional_expression
  [
    "?"
    ":"
  ] @operator)

"=" @operator

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

(template_type
  [
    "<"
    ">"
  ] @punctuation.bracket)

[
  ";"
  ","
  "."
  "::"
] @punctuation.delimiter

(enum_declaration
  ":" @punctuation.delimiter)

(enum_value
  ":" @punctuation.delimiter)
