(package_declaration
  "package" @context
  name: (package_name) @name
  version: (version) @name) @item

(interface_declaration
  "interface" @context
  name: (identifier) @name) @item

(compound_declaration
  kind: _ @context
  name: (identifier) @name) @item

(enum_declaration
  "enum" @context
  name: (identifier) @name) @item

(typedef_declaration
  "typedef" @context
  name: (identifier) @name) @item

(method_declaration
  name: (identifier) @name) @item
