# Requires the tree-sitter CLI: cargo install --locked --debug tree-sitter-cli
TREE_SITTER ?= tree-sitter
GRAMMARS := $(patsubst %/grammar.js,%,$(wildcard tree-sitter/*/grammar.js))

# Evaluate grammar.js with the CLI's built-in QuickJS instead of Node.
export TREE_SITTER_JS_RUNTIME := native

.PHONY: generate test check

generate:
	@for g in $(GRAMMARS); do (cd $$g && $(TREE_SITTER) generate) || exit 1; done

test:
	@for g in $(GRAMMARS); do (cd $$g && $(TREE_SITTER) test --rebuild) || exit 1; done

# For every extension that uses a grammar from this repo, check that its
# queries compile against that grammar (Zed silently drops a query with a
# stale node name) and that the pinned `rev` matches the grammar at HEAD.
check: test
	@for f in extensions/*/extension.toml; do \
	  p=$$(sed -n 's/^path = "\(.*\)"/\1/p' $$f); [ -n "$$p" ] || continue; \
	  r=$$(sed -n 's/^rev = "\(.*\)"/\1/p' $$f); \
	  for q in $$(dirname $$f)/languages/*/*.scm; do \
	    $(TREE_SITTER) query -q -p $$p $$q /dev/null >/dev/null || { echo "$$q: invalid query"; exit 1; }; \
	  done; \
	  git diff --quiet $$r HEAD -- $$p || { echo "$$f: rev $$r is not $$p at HEAD; commit, push and update rev"; exit 1; }; \
	done
	@echo "All checks passed."
