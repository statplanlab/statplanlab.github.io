# Third-party notices / Avisos de terceros

MIT applies only to original code authorized by the author. Logo, visual identity and third-party evidence excluded. Documentation and synthetic fixtures need their own distribution decision.

Source provenance still to be established:
- engine.js: 32-bit mixing constants occur in public hash-function discussions/implementations; this does not establish the source of this code. See https://github.com/skeeto/hash-prospector/issues/19.
- planning3.js: widely used Lanczos coefficients; record the concrete source if code was adapted.
- Fixtures and density reference: document creation and permission; references alone do not impose a code license.
No third-party license or copyright notice is removed. No claim of complete clearance.

## Stage 10.12 source-reference findings / Referencias de procedencia
- TheIronBorn: published integer-mixer parameter sequence in skeeto/hash-prospector, issue 19. Repository declares the Unlicense. The mathematical parameters are acknowledged; this is not a finding that external source code was copied.
  https://github.com/skeeto/hash-prospector
  https://github.com/skeeto/hash-prospector/issues/19
- Lanczos (1964), gamma approximation: https://doi.org/10.1137/0701008
  A public table containing the same widely circulated numerical constants is described at https://en.wikipedia.org/wiki/Lanczos_approximation . This is a mathematical-reference notice; original implementation authorship is not inferred.
- No additional third-party license is asserted for code of unknown origin. Preserve any actual third-party notices and confirm source-code provenance before public distribution.
