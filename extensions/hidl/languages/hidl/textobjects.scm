(interface_declaration
  body: (interface_body
    "{"
    (_)* @class.inside
    "}")) @class.around

(compound_declaration
  body: (field_list
    "{"
    (_)* @class.inside
    "}")) @class.around

(enum_declaration
  body: (enumerator_list
    "{"
    (_)* @class.inside
    "}")) @class.around

(method_declaration) @function.around

(comment)+ @comment.around
