import { apiKeysApi } from "@/features/api-keys/api";
import { consoleApi } from "@/lib/console";

jest.mock("@/lib/console", () => ({
  consoleApi: {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));

const mocked = consoleApi as unknown as {
  get: jest.Mock;
  post: jest.Mock;
  patch: jest.Mock;
  put: jest.Mock;
  delete: jest.Mock;
};

describe("apiKeysApi", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("reads current key", async () => {
    mocked.get.mockResolvedValue({ id: "1" });
    await apiKeysApi.current();
    expect(mocked.get).toHaveBeenCalledWith(expect.stringContaining("/get_api_key"));
  });

  it("rotates, updates and inactivates", async () => {
    mocked.post.mockResolvedValue({ id: "2" });
    mocked.patch.mockResolvedValue({ id: "2" });
    mocked.put.mockResolvedValue({ id: "2" });
    await apiKeysApi.rotate({ scopes: ["console:get_all_users"] });
    await apiKeysApi.update({ scopes: [] });
    await apiKeysApi.inactivate();
    expect(mocked.post).toHaveBeenCalledWith(expect.stringContaining("/generate_api_key"), {
      scopes: ["console:get_all_users"],
    });
    expect(mocked.patch).toHaveBeenCalledWith(expect.stringContaining("/api_key"), { scopes: [] });
    expect(mocked.put).toHaveBeenCalledWith(expect.stringContaining("/inactivate_api_key"));
  });

  it("lists keys for the partner", async () => {
    mocked.get.mockResolvedValue([]);
    await apiKeysApi.list("p1");
    expect(mocked.get).toHaveBeenCalledWith(expect.stringContaining("/api_keys?partner_id=p1"));
  });

  it("creates a key with scopes and audiences", async () => {
    mocked.post.mockResolvedValue({ id: "1", key: "ck_live_x" });
    const input = { scopes: ["talko:get_leads"], audiences: ["talko"], expires_at: null };
    await apiKeysApi.create(input);
    expect(mocked.post).toHaveBeenCalledWith(expect.stringMatching(/\/api_keys$/), input);
  });

  it("revokes one key by id", async () => {
    mocked.delete.mockResolvedValue({ id: "k 1" });
    await apiKeysApi.revoke("k 1", "p1");
    expect(mocked.delete).toHaveBeenCalledWith(
      expect.stringContaining("/api_keys/k%201?partner_id=p1"),
    );
  });
});
