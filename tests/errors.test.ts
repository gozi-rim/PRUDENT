import { describe, expect, it } from "vitest";
import { toFriendlyError } from "@/lib/errors";

describe("plain-English error translator", () => {
  it("maps row-level security violations to short plain English", () => {
    expect(
      toFriendlyError({
        code: "42501",
        message: 'new row violates row-level security policy for table "transactions"',
      })
    ).toBe("You do not have permission to perform this action.");
  });

  it("maps duplicate key errors to plain English", () => {
    expect(
      toFriendlyError({
        code: "23505",
        message: 'duplicate key value violates unique constraint "organizations_name_key"',
      })
    ).toBe("A record with that name or reference already exists.");
  });

  it("maps invalid login credentials to plain English", () => {
    expect(
      toFriendlyError({ message: "Invalid login credentials" })
    ).toBe("Incorrect email or password.");
  });

  it("never leaks unknown technical messages", () => {
    expect(
      toFriendlyError(
        { message: "ECONNREFUSED 127.0.0.1:5432 pg_catalog.pg_class" },
        "Could not save your changes. Please try again."
      )
    ).toBe("Could not save your changes. Please try again.");
  });
});
