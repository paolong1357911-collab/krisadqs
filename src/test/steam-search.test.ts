import { describe, expect, it } from "vitest";
import { cleanSteamGameTitle, findExactSteamAppId, preferredSteamMovieUrl } from "@/lib/steam-search";

describe("automatic Steam title search", () => {
  it("removes Steam Key, Steam Offline, CD-Key, and trailing Global metadata", () => {
    expect(cleanSteamGameTitle("ELDEN RING Steam Key Global")).toBe("ELDEN RING");
    expect(cleanSteamGameTitle("Baldur's Gate 3 Steam Offline CD-Key")).toBe("Baldur's Gate 3");
  });

  it("keeps Global when it is part of the real game title", () => {
    expect(cleanSteamGameTitle("Counter-Strike: Global Offensive Steam Key")).toBe("Counter-Strike: Global Offensive");
  });

  it("matches the exact game despite punctuation and trademark symbols", () => {
    expect(findExactSteamAppId("ELDEN RING™ Steam Key GLOBAL", [
      { id: 2622380, name: "ELDEN RING NIGHTREIGN" },
      { id: 1245620, name: "Elden Ring" },
    ])).toBe("1245620");
  });

  it("does not guess a sequel, DLC, or partial title match", () => {
    expect(findExactSteamAppId("ELDEN RING Steam Key", [
      { id: 2622380, name: "ELDEN RING NIGHTREIGN" },
      { id: 2778580, name: "ELDEN RING Shadow of the Erdtree" },
    ])).toBeNull();
  });

  it("prefers MP4, then WebM, and retains HLS as a playable fallback", () => {
    expect(preferredSteamMovieUrl({ mp4: { max: "movie.mp4" }, webm: { max: "movie.webm" }, hls_h264: "movie.m3u8" })).toBe("movie.mp4");
    expect(preferredSteamMovieUrl({ webm: { max: "movie.webm" }, hls_h264: "movie.m3u8" })).toBe("movie.webm");
    expect(preferredSteamMovieUrl({ hls_h264: "movie.m3u8" })).toBe("movie.m3u8");
  });
});
