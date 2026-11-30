(import_statement
  "import" @context
  path: (argument) @name) @item

(action
  "on" @context
  triggers: (trigger_list) @name) @item

(service
  "service" @context
  name: (argument) @name) @item

(subsystem
  [
    "subsystem"
    "driver"
  ] @context
  name: (argument) @name) @item
