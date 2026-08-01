import { createFileRoute, redirect } from "@tanstack/react-router";

/**
 * Legacy organiser sign-in route. All authentication now goes through the
 * unified /login page, which detects the user's role automatically.
 * This route exists solely so that old bookmarks and links still work.
 */
export const Route = createFileRoute("/auth")({
  beforeLoad: () => {
    throw redirect({ to: "/login" });
  },
  component: () => null,
});
