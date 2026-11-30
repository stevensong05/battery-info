import { describe, expect, it } from "vitest";
import { resolveAccessRole } from "./github";

describe("GitHub repository roles", () => {
  it("grants the owner and repository admins full access", () => {
    expect(resolveAccessRole("owner", "owner", {})).toBe("admin");
    expect(resolveAccessRole("staff", "owner", { admin: true })).toBe("admin");
  });

  it("maps repository write access to product manager", () => {
    expect(
      resolveAccessRole("product-manager", "owner", { push: true }),
    ).toBe("product-manager");
    expect(
      resolveAccessRole("maintainer", "owner", { maintain: true }),
    ).toBe("product-manager");
  });

  it("makes every other login view-only", () => {
    expect(resolveAccessRole("viewer", "owner", { pull: true })).toBe("viewer");
    expect(resolveAccessRole("unknown", "owner", {})).toBe("viewer");
  });
});
