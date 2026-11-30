#include "tree_sitter/parser.h"

#include <stdbool.h>

enum TokenType {
  END_OF_FILE,
  ERROR_SENTINEL,
};

void *tree_sitter_android_init_external_scanner_create(void) { return NULL; }

void tree_sitter_android_init_external_scanner_destroy(void *payload) {}

unsigned tree_sitter_android_init_external_scanner_serialize(void *payload,
                                                             char *buffer) {
  return 0;
}

void tree_sitter_android_init_external_scanner_deserialize(void *payload,
                                                           const char *buffer,
                                                           unsigned length) {}

bool tree_sitter_android_init_external_scanner_scan(void *payload,
                                                    TSLexer *lexer,
                                                    const bool *valid_symbols) {
  if (valid_symbols[ERROR_SENTINEL] || !valid_symbols[END_OF_FILE]) {
    return false;
  }

  // Skip trailing horizontal whitespace before checking for the end of input.
  while (lexer->lookahead == ' ' || lexer->lookahead == '\t' ||
         lexer->lookahead == '\r' || lexer->lookahead == '\f') {
    lexer->advance(lexer, true);
  }

  if (lexer->eof(lexer)) {
    lexer->result_symbol = END_OF_FILE;
    return true;
  }
  return false;
}
