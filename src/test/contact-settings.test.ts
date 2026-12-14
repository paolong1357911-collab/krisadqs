import { describe, expect, it } from "vitest";
import { contactSettingsError } from "@/lib/store-management";

describe("contact settings", () => {
  it("accepts secure LINE and Facebook links", () => {
    expect(contactSettingsError("https://line.me/R/ti/p/@wayskeyshop", "support@wayskeyshop.com", "https://facebook.com/wayskeyshop")).toBeNull();
  });

  it("allows unused links to stay blank", () => {
    expect(contactSettingsError("", "support@wayskeyshop.com", "")).toBeNull();
  });

  it("rejects insecure or malformed external links", () => {
    expect(contactSettingsError("http://line.me/shop", "support@wayskeyshop.com", "")).not.toBeNull();
    expect(contactSettingsError("", "support@wayskeyshop.com", "not-a-link")).not.toBeNull();
  });

  it("rejects a malformed contact email", () => {
    expect(contactSettingsError("", "support-at-wayskeyshop", "")).not.toBeNull();
  });
});
