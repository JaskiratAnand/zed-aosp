; Captures are written so that no node gets two different captures, which
; keeps the result independent of pattern precedence.

(comment) @comment

; Sections

[
  "on"
  "service"
  "import"
  "subsystem"
  "driver"
] @keyword

; Triggers: on early-init && property:sys.boot_completed=1

(event_trigger) @constant

(property_trigger
  "property:" @keyword)

(property_trigger
  "=" @operator)

(property_value) @string

"&&" @operator

; System property names, in triggers and in ${...} expansions

(property_name) @property

(expansion
  [
    "${"
    "}"
  ] @punctuation.special)

(expansion
  ":-" @operator)

(expansion
  default: (default_value) @string)

; Service and subsystem headers: service zygote /system/bin/app_process64

(service
  name: (argument) @type)

(subsystem
  name: (argument) @type)

(service
  path: (argument) @string.special)

(import_statement
  path: (argument) @string.special)

; Commands (in `on` sections) and options (in `service`/`subsystem` sections)

[
  (command_name)
  (option_name)
] @function

; ueventd.rc device permissions: /dev/null 0666 root root

(permission
  path: (path) @string.special)

; Arguments. Only `argument:` fields, so section names and paths above keep
; a single capture.

(_
  argument: (argument) @string.special
  (#match? @string.special "^/"))

(_
  argument: (argument) @number
  (#match? @number "^(0[xX][0-9a-fA-F]+|-?[0-9]+[KMGkmg]?)$"))

(_
  argument: (argument) @boolean
  (#match? @boolean "^(true|false)$"))

; SELinux contexts: u:r:zygote:s0, u:object_r:system_file:s0
(_
  argument: (argument) @string.special.symbol
  (#match? @string.special.symbol "^u:(object_)?r:"))

(string) @string
