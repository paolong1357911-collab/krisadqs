import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProductGallery } from "@/components/store/ProductGallery";

describe("gameplay gallery", () => {
  it("moves between images and opens the full-size view", () => {
    render(<ProductGallery title="Test Game" images={["https://example.com/one.jpg", "https://example.com/two.jpg"]} />);

    fireEvent.click(screen.getByRole("button", { name: "ภาพถัดไป" }));
    expect(screen.getByAltText("เกมเพลย์ Test Game ภาพที่ 2")).toHaveAttribute("src", "https://example.com/two.jpg");

    fireEvent.click(screen.getByRole("button", { name: "ขยายภาพเกมเพลย์ที่ 2" }));
    expect(screen.getByRole("dialog")).toBeVisible();
    expect(screen.getByAltText("ภาพเกมเพลย์ขยายของ Test Game")).toHaveAttribute("src", "https://example.com/two.jpg");
  });

  it("switches between a trailer and a screenshot in one gallery", () => {
    render(<ProductGallery
      title="Test Game"
      videos={[{ id: "trailer-1", title: "Official Trailer", videoUrl: "https://example.com/trailer.mp4", thumbnailUrl: "https://example.com/trailer.jpg" }]}
      images={["https://example.com/one.jpg"]}
    />);

    expect(screen.getByLabelText("Official Trailer")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "ดูภาพที่ 1" }));
    expect(screen.getByAltText("เกมเพลย์ Test Game ภาพที่ 1")).toHaveAttribute("src", "https://example.com/one.jpg");
    expect(screen.queryByLabelText("Official Trailer")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "ดูวิดีโอที่ 1" }));
    expect(screen.getByLabelText("Official Trailer")).toBeVisible();
  });
});
