import { describe, expect, it } from "vitest";
import { faq, type FaqFacts } from "@/content/faq";

const facts: FaqFacts = {
  freeGenerations: 20,
  proGenerations: 500,
  freeClients: 1,
  proClients: 10,
  proPrice: 29,
  trialDays: 14,
  refundDays: 14,
  perMinute: 6,
  supportEmail: "help@app.example",
  supportResponseHours: 24,
};

describe("FAQ", () => {
  it("answers at least 10 distinct questions", () => {
    const questions = faq(facts).map((entry) => entry.question);
    expect(questions.length).toBeGreaterThanOrEqual(10);
    expect(new Set(questions).size).toBe(questions.length);
  });

  it("quotes the app's own numbers and the support address without legacy copy", () => {
    const text = faq(facts)
      .map((entry) => entry.answer)
      .join("\n");
    expect(text).toContain("20 generations a month");
    expect(text).toContain("up to 1 client Brand Brain");
    expect(text).toContain(
      "Pro ($29 a month) gives you 500 generations a month and up to 10 client Brand Brains",
    );
    expect(text).toContain("14 days free");
    expect(text).toContain("more than 6 requests in a minute");
    expect(text).toContain("help@app.example");
    expect(text).toContain("within 24 hours");
    expect(text).not.toMatch(
      /without signing up|free generations without|every template/i,
    );
  });

  it("doesn't invent numbers when the plans can't be read", () => {
    const text = faq({
      ...facts,
      freeGenerations: undefined,
      proGenerations: undefined,
      freeClients: undefined,
      proClients: undefined,
      proPrice: undefined,
    })
      .map((entry) => entry.answer)
      .join("\n");
    expect(text).toContain(
      "The free plan gives you a monthly allowance of generations. Pro gives you more generations",
    );
    expect(text).not.toContain("undefined");
  });

  it("says unlimited for a plan without a limit", () => {
    const cost = faq({ ...facts, proGenerations: null, proClients: null }).find(
      (entry) => entry.question === "How much does it cost?",
    )!;
    expect(cost.answer).toContain(
      "Pro ($29 a month) gives you unlimited generations and unlimited client Brand Brains",
    );
  });
});
