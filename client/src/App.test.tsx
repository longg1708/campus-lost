import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";

describe("CampusLost App component", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders empty state when there are no posts", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify([]), { status: 200, headers: { "Content-Type": "application/json" } })
    );

    render(<App />);
    expect(await screen.findByText(/No posts yet/i)).toBeInTheDocument();
  });

  it("renders fetched posts with type and status badges", async () => {
    const mockPosts = [
      {
        id: 1,
        title: "Thẻ sinh viên DE191106",
        type: "lost",
        category: "ID Card",
        location: "Thư viện tầng 2",
        description: "",
        contactInfo: "",
        status: "open",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify(mockPosts), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      })
    );

    render(<App />);
    expect(await screen.findByText("Thẻ sinh viên DE191106")).toBeInTheDocument();
    expect(screen.getByText("LOST")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Mark as Resolved/i })).toBeInTheDocument();
  });

  it("displays an error alert when loading posts fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ error: "Database unavailable" }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      })
    );

    render(<App />);
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Database unavailable");
    });
  });
});
