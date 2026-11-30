; Captures are written so that no node gets two different captures, which
; keeps the result independent of pattern precedence.

(comment) @comment

"import" @keyword

(path) @string.special

; import /vendor/build.prop ro.vendor.*
(filter) @property

(key) @property

[
  "="
  "?="
] @operator

((value) @boolean
  (#match? @boolean "^(true|false)$"))

((value) @number
  (#match? @number "^-?[0-9]+(\\.[0-9]+)?$"))

((value) @string
  (#not-match? @string "^(true|false|-?[0-9]+(\\.[0-9]+)?)$"))
