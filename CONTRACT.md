# Catalogue queries component

## Purpose and facilities
Scoped read-only product and timed-service offers, explicit currency-bearing prices and bounded pagination. No storage or authoring operations are exposed.

Facilities: `catalogue-query` (Scoped read-only product and timed-service offers, explicit currency-bearing prices and bounded pagination).

## User inputs
Trusted context, an offer identifier or kind, a language tag and a bounded page size.

## Artefacts and dependencies
`component.json` maps every `implementation/` source into `components/catalogue-query/`:

- `implementation/server/index.mjs` -> `components/catalogue-query/server/index.mjs`
- `implementation/server/money-values.mjs` -> `components/catalogue-query/server/money-values.mjs`
- `implementation/server/values.mjs` -> `components/catalogue-query/server/values.mjs`

Dependencies: none.
`tools.lock.json` pins verification tools: node 26.14. Licence: `Apache-2.0` (`LICENCE`, `NOTICE`).

## Provided interfaces
- `interfaces/catalogue-query.json` defines `catalogue-query` (com.clodhub/catalogue-query) version 1.0.0.

## Required interfaces
None.

## Integration
Inject source.readOffers(context, language, {signal}). Its promise returns current product and service offers scoped to the trusted organisation.

## Visual definition and connected examples
`visual/definition.json` maps its ports to the provided and required interfaces. `visual/examples/connected.json` connects the component to an illustrative application consumer. Both image formats and a text description are retained under `visual/output/`.

## Infrastructure
Node 26.14. No database or provider account is required by the query itself.

## Verification
The shared checks cover product and service shapes, permissions, source failures, pagination bindings and isolated values.

- `node --test tests/web.test.mjs` (web, required-local; tools: node 26.14)

## Scenarios and presentation
Shop ordering reads product unit prices. Appointment selection reads service options with explicit durations.

## Updates and removal
The query owns no stored records. The injected authoring source retains its data.
