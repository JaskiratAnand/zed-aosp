; Modules are listed by type and name: cc_library "libfoo"
(module
  type: (identifier) @context
  (property
    field: (identifier) @_field
    value: (_) @name)
  (#eq? @_field "name")) @item

; Blocks without a name
(module
  type: (identifier) @name
  (#any-of? @name "package" "soong_namespace")) @item

; Top-level variables: common_srcs = [...]
(assignment
  left: (identifier) @name) @item
