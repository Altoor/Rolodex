import { describe, expect, it } from "vitest";
import { canChangeAdminStatus } from "./admin-rules";

describe("canChangeAdminStatus", () => {
  it("allows promoting a regular user", () => {
    expect(
      canChangeAdminStatus({
        adminCount: 1,
        targetIsAdmin: false,
        nextIsAdmin: true,
      }),
    ).toBe(true);
  });

  it("allows demoting an admin while another admin remains", () => {
    expect(
      canChangeAdminStatus({
        adminCount: 2,
        targetIsAdmin: true,
        nextIsAdmin: false,
      }),
    ).toBe(true);
  });

  it("refuses to remove the last admin", () => {
    expect(
      canChangeAdminStatus({
        adminCount: 1,
        targetIsAdmin: true,
        nextIsAdmin: false,
      }),
    ).toBe(false);
  });

  it("treats keeping an admin as a no-op", () => {
    expect(
      canChangeAdminStatus({
        adminCount: 1,
        targetIsAdmin: true,
        nextIsAdmin: true,
      }),
    ).toBe(true);
  });
});
