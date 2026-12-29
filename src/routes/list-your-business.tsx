import { liveServices } from "../lib/config";
import { createFileRoute } from "@tanstack/react-router";
import { BusinessApplicationFlow } from "../components/business-application";
export const Route = createFileRoute("/list-your-business")({
  head: () => ({
    meta: [
      { title: "List your business — Auto Services & Suppliers" },
      {
        name: "description",
        content: liveServices
          ? "Prepare an automotive service or supplier listing, save a private draft and submit it for staff review."
          : "Prepare an automotive service or supplier listing for future staff review. Submission is not yet available.",
      },
    ],
  }),
  component: BusinessApplicationFlow,
});
