import { afterAll, describe, expect, test } from "bun:test";
import postgres from "postgres";
import { evaluatePercentageTiers, pricingDetailsSchema } from "./fee-formatting";
import {
  amazonReferralFee, calculateFees, CATEGORIES, MARKETPLACES,
  type FeeInputs, type Marketplace,
} from "./marketplace-fees";

type FeeDatabaseRow = {
  marketplace: string;
  fee_name: string;
  category: string;
  fee_type: string;
  value: number | string | null;
  value_type: string;
  pricing_details: unknown;
};

const connection = process.env["SUPABASE_DB_URL"];
if (!connection) throw new Error("SUPABASE_DB_URL is required for the live calculator/fee-database audit.");
const sql = postgres(connection, { max: 1, prepare: false, connect_timeout: 10, idle_timeout: 5 });
const rows = await sql<FeeDatabaseRow[]>`
  SELECT marketplace, fee_name, category, fee_type, value, value_type, pricing_details
  FROM public.fee_records
  WHERE marketplace IN ('Amazon', 'Walmart', 'Shopify', 'Etsy')
  ORDER BY marketplace, fee_type, category, fee_name
`;
afterAll(async () => { await sql.end(); });

const AMAZON_CATEGORIES: Record<string, string> = {
  apparel: "Clothing and Accessories",
  beauty: "Beauty, Health and Personal Care",
  books: "Books",
  electronics: "Consumer Electronics",
  electronics_accessories: "Electronics Accessories",
  grocery: "Grocery and Gourmet",
  home: "Home & Kitchen",
  tools: "Tools and Home Improvement",
  toys: "Toys and Games",
};
const WALMART_CATEGORIES: Record<string, string> = {
  apparel: "Apparel & Accessories",
  electronics: "Consumer Electronics",
  home: "Home, Kitchen, Decor & Garden",
};
const PRICES = [0, 1, 10, 15, 15.01, 20, 20.01, 29.99, 100, 100.01, 7500];
const base: FeeInputs = {
  price: 30, cost: 0, shipping: 0, marketplace: "amazon", category: "home",
  weightLb: 1, sizeTier: "small_standard", storageMonths: 2,
};

function row(marketplace: string, category: string, feeType = "Referral"): FeeDatabaseRow {
  const matches = rows.filter((candidate) =>
    candidate.marketplace === marketplace && candidate.category === category && candidate.fee_type === feeType);
  if (matches.length !== 1 || !matches[0]) throw new Error(`Expected one ${marketplace} / ${category} / ${feeType} record; found ${matches.length}.`);
  return matches[0];
}

function expectedPercentageFee(record: FeeDatabaseRow, priceMinor: number): number {
  const details = pricingDetailsSchema.parse(record.pricing_details);
  if (details.kind === "tiered") {
    const result = evaluatePercentageTiers(details, priceMinor);
    if (result === null) throw new Error(`Cannot evaluate ${record.marketplace} / ${record.category}.`);
    return result;
  }
  if (details.kind !== "simple" || record.value === null || record.value_type !== "percent") {
    throw new Error(`Expected a simple percentage for ${record.marketplace} / ${record.category}.`);
  }
  return Math.max(priceMinor * Number(record.value), details.minimum_minor ?? 0);
}

function expectClose(actualDollars: number, expectedMinor: number) {
  expect(actualDollars * 100).toBeCloseTo(expectedMinor, 6);
}

describe("live calculator ↔ Fee Database coverage", () => {
  test("every calculator marketplace is audited", () => {
    expect(Object.keys({ amazon: true, walmart: true, shopify: true, etsy: true }).sort()).toEqual(MARKETPLACES.map((item) => item.id).sort());
    expect(new Set(rows.map((item) => item.marketplace))).toEqual(new Set(MARKETPLACES.map((item) => item.label.replace(" FBA", "").replace(" Marketplace", ""))));
  });

  test("every calculator category has an Amazon mapping and a Walmart modeled-or-excluded mapping", () => {
    const categories = CATEGORIES.map((item) => item.id);
    expect(Object.keys(AMAZON_CATEGORIES).sort()).toEqual([...categories].sort());
    expect([...Object.keys(WALMART_CATEGORIES), "beauty", "books", "electronics_accessories", "grocery", "tools", "toys"].sort()).toEqual([...categories].sort());
  });
});

describe("Amazon referral outputs match live database rates, tiers, minimums and closing fee", () => {
  for (const [category, databaseCategory] of Object.entries(AMAZON_CATEGORIES)) {
    test(`${category} ↔ ${databaseCategory}`, () => {
      const record = row("Amazon", databaseCategory);
      for (const price of PRICES) {
        const priceMinor = Math.round(price * 100);
        expectClose(amazonReferralFee(category, price), expectedPercentageFee(record, priceMinor));
      }
    });
  }

  test("Books closing fee matches the separate database minor-unit value", () => {
    const details = pricingDetailsSchema.parse(row("Amazon", "Books").pricing_details);
    if (details.kind !== "simple" || details.separate_closing_minor === undefined) throw new Error("Expected Amazon Books referral and closing-fee details.");
    expect(calculateFees({ ...base, category: "books" }).closingFee * 100).toBe(details.separate_closing_minor);
  });
});

describe("Walmart referral outputs match live database rates and tiers", () => {
  for (const [category, databaseCategory] of Object.entries(WALMART_CATEGORIES)) {
    test(`${category} ↔ ${databaseCategory}`, () => {
      const record = row("Walmart", databaseCategory);
      for (const price of PRICES) {
        const priceMinor = Math.round(price * 100);
        const result = calculateFees({ ...base, marketplace: "walmart", category, price });
        expectClose(result.referralFee, expectedPercentageFee(record, priceMinor));
      }
    });
  }

  test("every other calculator category stays explicitly unsupported instead of borrowing a database rate", () => {
    for (const category of CATEGORIES.map((item) => item.id).filter((item) => !(item in WALMART_CATEGORIES))) {
      const result = calculateFees({ ...base, marketplace: "walmart", category });
      expect(result.referralFee).toBe(0);
      expect(result.unsupported.some((item) => item.includes("Walmart referral fee"))).toBe(true);
    }
  });
});

describe("Shopify and Etsy component outputs match live database values", () => {
  test("Shopify Basic U.S. standard online card processing", () => {
    const record = row("Shopify", "Basic plan — U.S. standard online cards", "Card processing");
    const details = pricingDetailsSchema.parse(record.pricing_details);
    if (details.kind !== "processing" || record.value === null) throw new Error("Expected Shopify Basic processing details.");
    for (const price of PRICES) {
      const expected = Math.round(price * 100) * Number(record.value) + details.fixed_minor;
      const result = calculateFees({ ...base, marketplace: "shopify", price });
      expectClose(result.paymentProcessingFee, expected);
      expectClose(result.referralFee, expected);
    }
  });

  test("Etsy transaction, U.S. payment processing and ordinary listing", () => {
    const transaction = row("Etsy", "Selling — U.S. fee basis", "Transaction");
    const processing = row("Etsy", "U.S. bank-account pricing", "Payment processing");
    const listing = row("Etsy", "Listing", "Listing");
    const processingDetails = pricingDetailsSchema.parse(processing.pricing_details);
    if (processingDetails.kind !== "processing" || transaction.value === null || listing.value === null) throw new Error("Expected complete Etsy fee details.");
    for (const price of PRICES) {
      const priceMinor = Math.round(price * 100);
      const expectedTransaction = priceMinor * Number(transaction.value);
      const expectedProcessing = priceMinor * Number(processing.value) + processingDetails.fixed_minor;
      const expectedListing = Number(listing.value) * 100;
      const result = calculateFees({ ...base, marketplace: "etsy", price });
      expectClose(result.transactionFee, expectedTransaction);
      expectClose(result.paymentProcessingFee, expectedProcessing);
      expectClose(result.listingFee, expectedListing);
      expectClose(result.referralFee, expectedTransaction + expectedProcessing + expectedListing);
    }
  });
});

describe("database-priced costs that the calculator intentionally does not estimate remain explicit", () => {
  test("Amazon storage and FBA fulfillment", () => {
    expect(rows.some((item) => item.marketplace === "Amazon" && item.fee_type === "Storage" && Number(item.value) > 0)).toBe(true);
    const result = calculateFees({ ...base, storageMonths: 2 });
    expect(result.storageFee).toBe(0);
    expect(result.fulfillmentFee).toBe(0);
    expect(result.unsupported.some((item) => item.includes("Amazon storage"))).toBe(true);
    expect(result.unsupported.some((item) => item.includes("Amazon FBA fulfillment"))).toBe(true);
  });

  test("Walmart WFS fulfillment and storage", () => {
    for (const feeType of ["WFS fulfillment", "WFS storage"]) {
      expect(rows.some((item) => item.marketplace === "Walmart" && item.fee_type === feeType && Number(item.value) > 0)).toBe(true);
    }
    const result = calculateFees({ ...base, marketplace: "walmart", storageMonths: 2 });
    expect(result.storageFee).toBe(0);
    expect(result.fulfillmentFee).toBe(0);
    expect(result.unsupported.some((item) => item.includes("WFS fulfillment"))).toBe(true);
    expect(result.unsupported.some((item) => item.includes("WFS storage"))).toBe(true);
  });

  test("Shopify subscriptions and Etsy Offsite Ads stay excluded", () => {
    expect(rows.some((item) => item.marketplace === "Shopify" && item.fee_type === "Subscription" && Number(item.value) > 0)).toBe(true);
    expect(rows.some((item) => item.marketplace === "Etsy" && item.fee_type === "Advertising" && Number(item.value) > 0)).toBe(true);
    expect(calculateFees({ ...base, marketplace: "shopify" }).unsupported.some((item) => item.includes("subscription"))).toBe(true);
    expect(calculateFees({ ...base, marketplace: "etsy" }).unsupported.some((item) => item.includes("Offsite Ads"))).toBe(true);
  });
});
