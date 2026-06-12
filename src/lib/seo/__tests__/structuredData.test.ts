import { describe, it, expect } from "vitest";
import { getLiveTools } from "@/lib/tools/registry";
import {
  buildSoftwareApplicationLd,
  buildFaqLd,
  buildHowToLd,
  buildBreadcrumbLd,
} from "@/lib/seo/structuredData";

const tools = getLiveTools();

describe("structured data builders", () => {
  it("SoftwareApplication: free offer (price '0') with correct shape", () => {
    for (const tool of tools) {
      const ld = buildSoftwareApplicationLd(tool);
      expect(ld["@context"]).toBe("https://schema.org");
      expect(ld["@type"]).toBe("SoftwareApplication");
      expect(ld.name).toBe(tool.seo.h1);
      const offers = ld.offers as Record<string, unknown>;
      expect(offers["@type"]).toBe("Offer");
      expect(offers.price).toBe("0");
      expect(offers.priceCurrency).toBe("USD");
    }
  });

  it("FAQPage: one Question per FAQ entry", () => {
    for (const tool of tools) {
      const ld = buildFaqLd(tool);
      expect(ld["@type"]).toBe("FAQPage");
      const mainEntity = ld.mainEntity as Array<Record<string, unknown>>;
      expect(mainEntity).toHaveLength(tool.content.faq.length);
      expect(mainEntity[0]?.["@type"]).toBe("Question");
    }
  });

  it("HowTo: one HowToStep per how-to step, positioned in order", () => {
    for (const tool of tools) {
      const ld = buildHowToLd(tool);
      expect(ld["@type"]).toBe("HowTo");
      const steps = ld.step as Array<Record<string, unknown>>;
      expect(steps).toHaveLength(tool.content.howToSteps.length);
      steps.forEach((step, index) => {
        expect(step["@type"]).toBe("HowToStep");
        expect(step.position).toBe(index + 1);
      });
    }
  });

  it("BreadcrumbList: Home then the tool", () => {
    for (const tool of tools) {
      const ld = buildBreadcrumbLd(tool);
      expect(ld["@type"]).toBe("BreadcrumbList");
      const items = ld.itemListElement as Array<Record<string, unknown>>;
      expect(items).toHaveLength(2);
      expect(items[0]?.name).toBe("Home");
      expect(items[1]?.name).toBe(tool.seo.h1);
    }
  });
});
