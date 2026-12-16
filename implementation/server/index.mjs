import { authorise, canonical, copy, fail, fingerprint, integer, money, shape, text } from "./values.mjs";

const MAXIMUM_OFFERS = 10000;
const MAXIMUM_BYTES = 8 * 1024 * 1024;
const TIMEOUT_MILLISECONDS = 5000;

function language(value) {
  text(value, 100);
  try { return new Intl.Locale(value).toString(); }
  catch { fail("invalid_input", "Invalid language tag"); }
}

function price(value) {
  money(value);
  integer(value.amountMinor);
}

function offer(value) {
  if (value?.kind === "product") {
    shape(value, ["id", "revision", "kind", "title", "unitPrice"]);
    price(value.unitPrice);
  } else {
    shape(value, ["id", "revision", "kind", "title", "options"]);
    if (value.kind !== "service" || !Array.isArray(value.options) || !value.options.length || value.options.length > 100) {
      fail("invalid_input", "Invalid service options");
    }
    const ids = new Set();
    let currency;
    for (const option of value.options) {
      shape(option, ["id", "durationMinutes", "price"]);
      text(option.id);
      integer(option.durationMinutes, 1, 525600);
      price(option.price);
      if (ids.has(option.id) || currency && currency !== option.price.currency) fail("invalid_input", "Invalid service options");
      ids.add(option.id);
      currency = option.price.currency;
    }
  }
  text(value.id);
  integer(value.revision, 1);
  text(value.title, 500);
  if (!value.title.trim()) fail("invalid_input", "Empty offer title");
}

function operations(options) {
  shape(options, ["source"]);
  if (!options.source || typeof options.source.readOffers !== "function") fail("invalid_input", "source.readOffers is required");
  const source = options.source;

  async function read(context, tag) {
    const controller = new AbortController();
    let timer;
    try {
      const deadline = new Promise((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(new Error("Catalogue source deadline"));
        }, TIMEOUT_MILLISECONDS);
      });
      const rows = copy(await Promise.race([
        Promise.resolve().then(() => source.readOffers(copy(context), tag, { signal: controller.signal })),
        deadline,
      ]));
      if (!Array.isArray(rows) || rows.length > MAXIMUM_OFFERS) fail("invalid_input", "Invalid offer snapshot");
      const ids = new Set();
      for (const row of rows) {
        offer(row);
        if (ids.has(row.id)) fail("invalid_input", "Duplicate offer identifier");
        ids.add(row.id);
      }
      if (Buffer.byteLength(canonical(rows)) > MAXIMUM_BYTES) fail("invalid_input", "Offer snapshot is too large");
      rows.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
      return rows;
    } catch (error) {
      if (["unauthorised", "forbidden"].includes(error?.code)) throw error;
      fail("unavailable", "Catalogue source is unavailable or invalid");
    } finally { clearTimeout(timer); }
  }

  return Object.freeze({
    async get(context, input) {
      authorise(context, "catalogue:read");
      shape(input, ["id", "language"]);
      text(input.id);
      const tag = language(input.language);
      const found = (await read(context, tag)).find(row => row.id === input.id);
      if (!found) fail("not_found", "Offer not found");
      return found;
    },
    async list(context, input) {
      authorise(context, "catalogue:read");
      shape(input, ["kind", "language", "limit"], ["cursor"]);
      if (!["product", "service"].includes(input.kind)) fail("invalid_input", "Invalid offer kind");
      integer(input.limit, 1, 100);
      const tag = language(input.language);
      const rows = await read(context, tag);
      const binding = fingerprint({ organisationId: context.organisationId, actorId: context.actorId, language: tag,
        kind: input.kind, limit: input.limit, offers: rows });
      const filtered = rows.filter(row => row.kind === input.kind);
      let offset = 0;
      if (input.cursor !== undefined) {
        text(input.cursor, 1000);
        let cursor;
        try {
          if (!/^[A-Za-z0-9_-]+$/u.test(input.cursor)) throw new Error();
          cursor = JSON.parse(Buffer.from(input.cursor, "base64url").toString("utf8"));
          shape(cursor, ["binding", "offset"]);
          text(cursor.binding, 64);
          integer(cursor.offset, 1, MAXIMUM_OFFERS);
        } catch { fail("invalid_input", "Invalid catalogue cursor"); }
        if (cursor.binding !== binding) fail("conflict", "Catalogue cursor no longer matches this query");
        offset = cursor.offset;
        if (offset >= filtered.length || offset % input.limit) fail("invalid_input", "Invalid catalogue cursor position");
      }
      const end = Math.min(filtered.length, offset + input.limit);
      return {
        items: filtered.slice(offset, end),
        nextCursor: end < filtered.length ? Buffer.from(canonical({ binding, offset: end })).toString("base64url") : null,
      };
    },
  });
}

export class CatalogueQuery {
  constructor(options) {
    Object.assign(this, operations(options));
    Object.freeze(this);
  }
}

export function createCatalogueQuery(options) {
  return new CatalogueQuery(options);
}
