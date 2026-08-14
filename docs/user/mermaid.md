# Mermaid diagrams

Fenced `mermaid` blocks render as diagrams in chat, proposed plans, file preview, and pull request
markdown.

While a message is still streaming, only completed fences become diagrams. An incomplete fence at
the end of the stream stays as highlighted source until it is closed.

If a diagram cannot be parsed, T3 Code shows the highlighted source instead.

Diagram colors follow your current theme. Switching between light and dark redraws the diagram to
match.
