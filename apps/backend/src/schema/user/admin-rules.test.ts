import { describe, expect, it } from "vitest";
import { canChangeAdminStatus } from "./admin-rules";

describe("canChangeAdminStatus", () => {
  it("allows promoting a regular user", () => {
    expect(
      canChangeAdminStatus({
        adminCount: 1,
        targetIsAdmin: false,
        nextIsAdmin: true,
        isSelf: false,
      }),
    ).toBe(true);
  });

  it("allows demoting another admin while another admin remains", () => {
    expect(
      canChangeAdminStatus({
        adminCount: 2,
        targetIsAdmin: true,
        nextIsAdmin: false,
        isSelf: false,
      }),
    ).toBe(true);
  });

  it("refuses to let an admin demote themselves", () => {
    expect(
      canChangeAdminStatus({
        adminCount: 2,
        targetIsAdmin: true,
        nextIsAdmin: false,
        isSelf: true,
      }),
    ).toBe(false);
  });

  it("refuses to remove the last admin", () => {
    expect(
      canChangeAdminStatus({
        adminCount: 1,
        targetIsAdmin: true,
        nextIsAdmin: false,
        isSelf: false,
      }),
    ).toBe(false);
  });

  it("treats keeping an admin as a no-op", () => {
    expect(
      canChangeAdminStatus({
        adminCount: 1,
        targetIsAdmin: true,
        nextIsAdmin: true,
        isSelf: true,
      }),
    ).toBe(true);
  });
});
