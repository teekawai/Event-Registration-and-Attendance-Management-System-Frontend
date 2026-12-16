import { describe, expect, it } from "vitest";
import { ManagementError } from "./contracts";
import { assignMessage, loadRegion } from "./route.server";

describe("loadRegion", () => {
  it("keeps a failing region inside its tab", async () => {
    const failed = Promise.reject(new ManagementError(404, "Không tìm thấy phiên."));
    await expect(loadRegion(failed)).resolves.toEqual({
      value: null,
      error: "Không tìm thấy phiên.",
    });
  });

  it("rethrows redirects such as an expired session", async () => {
    const redirect = new Response(null, { status: 302, headers: { Location: "/login?expired=1" } });
    await expect(loadRegion(Promise.reject(redirect))).rejects.toBe(redirect);
  });

  it("rethrows 403 so the page can redirect to /403", async () => {
    const forbidden = new ManagementError(403, "Không có quyền.");
    await expect(loadRegion(Promise.reject(forbidden))).rejects.toBe(forbidden);
  });
});

describe("assignMessage", () => {
  it("keeps the usual message without an activation code", () => {
    expect(
      assignMessage("hung@example.com", { id: 21, accountCreated: false, activationCode: null }),
    ).toBe("Đã cập nhật sự kiện.");
  });

  it("shows a new account's code once with how to activate it", () => {
    const message = assignMessage("lan@example.com", {
      id: 40,
      accountCreated: true,
      activationCode: "K7QM2XPA",
    });
    expect(message).toContain("Đã tạo tài khoản chưa kích hoạt và phân công lan@example.com.");
    expect(message).toContain("Mã kích hoạt: K7QM2XPA.");
    expect(message).toContain("vào trang Đăng ký, nhập đúng email lan@example.com và mã trên");
    expect(message).toContain("gỡ rồi gán lại để nhận mã mới");
    expect(message).not.toContain("Mã cũ");
  });

  it("explains that no code is reissued for an account invited by another organiser (BR-08)", () => {
    const message = assignMessage("lan@example.com", {
      id: 40,
      accountCreated: false,
      activationCode: null,
      isActivated: false,
    });
    expect(message).toBe(
      "Đã phân công lan@example.com. Người này đã nhận mã từ lời mời trước. Nếu mất mã, nhờ nhà tổ chức đã mời hoặc Admin cấp lại.",
    );
  });

  it("warns that the previous code stops working for an existing inactive account", () => {
    const message = assignMessage("lan@example.com", {
      id: 40,
      accountCreated: false,
      activationCode: "R3HD8WNZ",
    });
    expect(message).toContain("Đã phân công lan@example.com.");
    expect(message).toContain("Mã cũ của tài khoản này không còn dùng được.");
  });
});
