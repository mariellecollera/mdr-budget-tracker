import { act, fireEvent, screen } from "@testing-library/react";
import { Link, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeAuth, fakeSession } from "../../test/fakeAuth";
import { renderApp } from "../../test/renderApp";
import LoginPage from "./LoginPage";
import PublicOnly from "./PublicOnly";
import RequireAuth from "./RequireAuth";
import { destination, rememberedPath } from "./redirect";
import { useSession } from "./useSession";

const supabase = vi.hoisted(() => ({ client: null as unknown }));

vi.mock("../../lib/supabase", () => ({
  getSupabase: () => supabase.client,
}));

let fake: ReturnType<typeof fakeAuth>;

function start(session = null as ReturnType<typeof fakeSession> | null) {
  fake = fakeAuth(session);
  supabase.client = fake;
}

function Page({ title }: { title: string }) {
  const { signOut } = useSession();
  return (
    <>
      <h1>{title}</h1>
      <button type="button" onClick={signOut}>
        Log out
      </button>
      <Link to="/login">Go to login</Link>
    </>
  );
}

function renderRoutes(path: string) {
  return renderApp(
    <Routes>
      <Route element={<PublicOnly />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>
      <Route element={<RequireAuth />}>
        <Route path="/" element={<Page title="Dashboard screen" />} />
        <Route path="/summary" element={<Page title="Summary screen" />} />
      </Route>
    </Routes>,
    path,
  );
}

function logIn() {
  fireEvent.change(screen.getByLabelText("email"), {
    target: { value: "mark@example.com" },
  });
  fireEvent.change(screen.getByLabelText("password"), {
    target: { value: "refine-the-data" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Log in" }));
}

const loginHeading = () => screen.findByRole("heading", { name: "Log In" });

beforeEach(() => start());

describe("RequireAuth", () => {
  it("sends a signed-out visitor to /login", async () => {
    const { location } = renderRoutes("/summary");

    expect(await loginHeading()).toBeTruthy();
    expect(location()).toBe("/login");
    expect(screen.queryByText("Summary screen")).toBeNull();
  });

  it("returns to the page asked for after logging in", async () => {
    const { location } = renderRoutes("/summary?view=week");
    await loginHeading();

    logIn();

    expect(await screen.findByText("Summary screen")).toBeTruthy();
    expect(location()).toBe("/summary?view=week");
  });

  it("leaves a failed link's error out of the page to return to", async () => {
    const { location } = renderRoutes(
      "/?error=access_denied&error_code=otp_expired&error_description=x",
    );
    await loginHeading();

    logIn();

    expect(await screen.findByText("Dashboard screen")).toBeTruthy();
    expect(location()).toBe("/");
  });

  it("lets a signed-in user through", async () => {
    start(fakeSession());

    renderRoutes("/summary");

    expect(await screen.findByText("Summary screen")).toBeTruthy();
  });

  it("starts at the Dashboard after logging out on purpose", async () => {
    start(fakeSession());
    const { location } = renderRoutes("/summary");

    fireEvent.click(await screen.findByRole("button", { name: "Log out" }));
    await loginHeading();

    expect(fake.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(screen.queryByText(/session expired/)).toBeNull();
    logIn();
    expect(await screen.findByText("Dashboard screen")).toBeTruthy();
    expect(location()).toBe("/");
  });

  it("explains an expired session and comes back to the page", async () => {
    start(fakeSession());
    renderRoutes("/summary");
    await screen.findByText("Summary screen");

    act(() => fake.setSession(null));

    expect(
      screen.getByText("Your session expired. Log in again."),
    ).toBeTruthy();
    logIn();
    expect(await screen.findByText("Summary screen")).toBeTruthy();
  });

  it.each([
    ["signing out", null],
    ["another user signing in", fakeSession({ id: "user-2" })],
  ])("drops cached data on %s", async (_name, next) => {
    start(fakeSession());
    const { queryClient } = renderRoutes("/");
    await screen.findByText("Dashboard screen");
    queryClient.setQueryData(["transactions"], ["private"]);

    act(() => fake.setSession(next));

    expect(queryClient.getQueryData(["transactions"])).toBeUndefined();
  });

  it("keeps cached data when the same user's token refreshes", async () => {
    start(fakeSession());
    const { queryClient } = renderRoutes("/");
    await screen.findByText("Dashboard screen");
    queryClient.setQueryData(["transactions"], ["mine"]);

    act(() => fake.setSession(fakeSession()));

    expect(queryClient.getQueryData(["transactions"])).toEqual(["mine"]);
  });
});

describe("PublicOnly", () => {
  it("sends a signed-in visitor from /login to the Dashboard", async () => {
    start(fakeSession());

    const { location } = renderRoutes("/login");

    expect(await screen.findByText("Dashboard screen")).toBeTruthy();
    expect(location()).toBe("/");
  });
});

describe("destination", () => {
  it.each([
    [{ from: "/summary" }, "/summary"],
    [null, "/"],
    [{}, "/"],
    [{ from: "//evil.example" }, "/"],
    [{ from: "https://evil.example" }, "/"],
  ])("turns %j into %s", (state, path) => {
    expect(destination(state)).toBe(path);
  });
});

describe("rememberedPath", () => {
  it.each([
    ["", "/summary"],
    ["?view=week", "/summary?view=week"],
    ["?code=abc", "/summary"],
    ["?view=week&error=x&error_code=y", "/summary?view=week"],
  ])("keeps the page from %j", (search, path) => {
    expect(rememberedPath("/summary", search)).toBe(path);
  });
});
