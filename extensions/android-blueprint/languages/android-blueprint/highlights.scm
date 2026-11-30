; Captures are written so that no node gets two different captures, which
; keeps the result independent of pattern precedence.

(comment) @comment

; Literals

[
  (raw_string_literal)
  (interpreted_string_literal)
] @string

(escape_sequence) @string.escape

(integer_literal) @number

(boolean_literal) @boolean

[
  (unset)
  (default)
  (any)
] @constant.builtin

; Modules: cc_library { name: "libfoo", ... }

(module
  type: (identifier) @function)

(module
  (property
    field: (identifier) @property))

(map_expression
  (property
    field: (identifier) @property))

; Variables

(assignment
  left: (identifier) @variable)

(assignment
  right: (identifier) @variable)

(property
  value: (identifier) @variable)

(list_expression
  element: (identifier) @variable)

(binary_expression
  left: (identifier) @variable)

(binary_expression
  right: (identifier) @variable)

(select_case
  value: (identifier) @variable)

(pattern_binding
  binding: (identifier) @variable)

; select(soong_config_variable("ns", "var"), { ... })

"select" @keyword

(condition
  name: (identifier) @function.builtin)

; Operators and punctuation

(operator) @operator

(property
  "=" @operator)

[
  ","
  ":"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket
