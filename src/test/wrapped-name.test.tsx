import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import Wrapped from "@/pages/Wrapped";

vi.mock("@tanstack/react-query", () => ({
  useQuery: ({ queryKey }: { queryKey: string[] }) => queryKey[0] === "wrapped-public"
    ? { data: { settings: { published: true, year: 2026, subtitle: "Our year" }, slides: [] }, isLoading: false }
    : { data: undefined, isFetching: false, isError: false },
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: vi.fn() } }));
vi.mock("@/components/wrapped/WrappedPlayer", () => ({ default: () => null }));

afterEach(cleanup);

describe("Wrapped empty name validation", () => {
  it.each(["", "   "])("rejects an empty or whitespace-only name (%j)", (value) => {
    render(<MemoryRouter><Wrapped /></MemoryRouter>);
    const input = screen.getByRole("textbox", { name: "Your Full Name" });
    fireEvent.change(input, { target: { value } });
    fireEvent.click(screen.getByRole("button", { name: /^Unlock$/ }));
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Please enter your name");
    fireEvent.change(input, { target: { value: "Ali" } });
    expect(input).toHaveAttribute("aria-invalid", "false");
  });
});