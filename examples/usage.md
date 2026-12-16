# Catalogue reads

Construct `createCatalogueQuery({source})`, where `source.readOffers(context, language, {signal})` returns current scoped offers. Read a product with `query.get(context, {id, language})`; its `unitPrice` is `{amountMinor, currency}`. Copy the returned title and price into the accepted order snapshot, with the customer's checked quantity.
