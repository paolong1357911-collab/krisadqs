import { beforeEach, describe, expect, it, vi } from "vitest";

const { getUser, rpc } = vi.hoisted(() => ({ getUser: vi.fn(), rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { getUser }, rpc },
}));

import { fetchAdminAccess } from "@/lib/admin-access";

describe("Administrator authorization", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("allows njtrat@gmail.com when Cloud grants admin", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "owner", email: "njtrat@gmail.com" } }, error: null });
    rpc.mockResolvedValue({ data: true, error: null });
    expect(await fetchAdminAccess("owner")).toBe(true);
    expect(rpc).toHaveBeenCalledWith("has_role", { _user_id: "owner", _role: "admin" });
  });

  it("does not grant admin to the owner email without a Cloud role", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "owner", email: "njtrat@gmail.com" } }, error: null });
    rpc.mockResolvedValue({ data: false, error: null });
    expect(await fetchAdminAccess("owner")).toBe(false);
  });

  it("denies members without an admin role", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "member", email: "member@example.com" } }, error: null });
    rpc.mockResolvedValue({ data: false, error: null });
    expect(await fetchAdminAccess("member")).toBe(false);
  });

  it("denies a supplied identity that does not match the signed-in user", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "member" } }, error: null });
    expect(await fetchAdminAccess("owner")).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("denies signed-out access", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: null });
    expect(await fetchAdminAccess("owner")).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("fails closed when role verification fails", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "owner" } }, error: null });
    rpc.mockResolvedValue({ data: null, error: new Error("unavailable") });
    await expect(fetchAdminAccess("owner")).rejects.toThrow("unavailable");
  });
});