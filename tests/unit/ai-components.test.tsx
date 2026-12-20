import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { Markdown } from "@/features/assistant/markdown";
import { ChatMessageView } from "@/features/assistant/chat-message";

describe("Markdown", () => {
  it("renders basic markdown", () => {
    const { container } = render(<Markdown content={"**bold** and `code`"} />);
    expect(container.querySelector("strong")?.textContent).toBe("bold");
    expect(container.querySelector("code")?.textContent).toBe("code");
  });

  it("sanitizes script injection", () => {
    const { container } = render(
      <Markdown content={'hello <script>alert(1)</script><img src=x onerror=alert(2)>'} />,
    );
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(container.innerHTML).not.toContain("onerror");
  });

  it("keeps safe links", () => {
    const { container } = render(<Markdown content={"[docs](https://example.com)"} />);
    const a = container.querySelector("a");
    expect(a?.getAttribute("href")).toBe("https://example.com");
  });
});

describe("ChatMessageView", () => {
  it("renders user and assistant messages differently", () => {
    const { rerender } = render(
      <ChatMessageView message={{ id: "1", role: "user", content: "hi" }} />,
    );
    expect(screen.getByText("hi")).toBeInTheDocument();
    rerender(
      <ChatMessageView message={{ id: "2", role: "assistant", content: "**hello**" }} />,
    );
    expect(screen.getByText("hello").tagName).toBe("STRONG");
  });

  it("shows copy button and copies content", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(
      <ChatMessageView message={{ id: "3", role: "assistant", content: "answer" }} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /copy/i }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("answer"));
  });

  it("shows regenerate only when handler provided", () => {
    const { rerender } = render(
      <ChatMessageView message={{ id: "4", role: "assistant", content: "x" }} />,
    );
    expect(screen.queryByRole("button", { name: /regenerate/i })).toBeNull();
    rerender(
      <ChatMessageView
        message={{ id: "4", role: "assistant", content: "x" }}
        onRegenerate={() => undefined}
      />,
    );
    expect(screen.getByRole("button", { name: /regenerate/i })).toBeInTheDocument();
  });
});
