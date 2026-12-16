# Catalogue queries instructions

## For the agent
Select the catalogue-query capability for read-only product and timed-service offers. Authoring remains separate.

- Select package `pkg:clod/com.clodhub/catalogue-query` version `0.1.0`.
- No installer settings.
- Connect the provided `catalogue-query` (com.clodhub/catalogue-query 1.0.0) to the consumer that needs it.
- No accounts or keys are needed.

## For the developer
Authenticate the actor before supplying context; do not use a client-supplied organisation or price as authority.

## How to check
From the component directory:

- `node --test tests/web.test.mjs` (web, required-local; tools: node 26.14)
- `python3 -m clod review <digest> --store STORE --policy POLICY --trusted --allow-network` runs the packaged checks.
