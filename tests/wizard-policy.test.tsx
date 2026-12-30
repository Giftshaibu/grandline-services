import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { BusinessApplicationFlow } from "../src/components/business-application";

const saved = vi.hoisted(() => ({
  resumed: false,
  application: {
    id: "draft",
    status: "draft",
    media: [
      { id: "photo", originalFilename: "workshop.jpg", status: "uploaded" },
    ],
  },
}));
vi.mock("../src/lib/config", async (original) => ({
  ...(await original<typeof import("../src/lib/config")>()),
  clerkKey: "fixture",
  liveServices: true,
}));
vi.mock("@clerk/tanstack-react-start", () => ({
  useAuth: () => ({ isLoaded: true, isSignedIn: true, userId: "owner" }),
}));
vi.mock("../src/components/auth", () => ({ AccountControl: () => null }));
vi.mock("../src/components/saved-application-photo", () => ({
  SavedApplicationPhoto: ({ filename }: { filename: string }) => (
    <span>{filename}</span>
  ),
}));
vi.mock("../src/lib/use-saved-application", () => ({
  useSavedApplication: () => ({
    selectedMedia: ["photo"], setSelectedMedia: vi.fn(),
    ready: true,
    editable: true,
    busy: false,
    publishPhone: false,
    execute: vi.fn(),
    businessId: "",
    businesses: [{ id: "shop", name: "Workshop" }],
    application: saved.resumed ? saved.application : null,
  }),
}));

const fields = [
  {
    name: "Fixture Workshop",
    location: "Lilongwe",
    description: "Local workshop and deliveries",
    areas: "Lilongwe",
    contactName: "Fixture Owner",
    phone: "+265999000000",
    email: "owner@example.test",
  },
  {},
];
it.each([false, true])(
  "walks three steps with one truthful caption and step-specific controls (saved=%s)",
  (resumed) => {
    saved.resumed = resumed;
    const { container } = render(<BusinessApplicationFlow />);
    for (let step = 0; step < 3; step++) {
      expect(container.querySelector(".draft-controls")).toBeNull();
      const captions = container.querySelectorAll(".grandline-step-caption");
      expect(captions).toHaveLength(1);
      const note = !resumed
        ? "not saved yet"
        : step === 0
          ? "draft saved"
          : "unsaved changes";
      expect(captions[0]).toHaveTextContent(`Step ${step + 1} of 3 — ${note}`);
      expect(
        screen.getAllByText(/not saved yet|draft saved|unsaved changes/i),
      ).toHaveLength(1);
      // Step indices start at zero. An existing draft already has a business.
      expect(
        screen.queryAllByRole("combobox", { name: "Business" }),
      ).toHaveLength(!resumed && step === 0 ? 1 : 0);
      expect(
        screen.queryAllByRole("checkbox", {
          name: "Show my phone and WhatsApp numbers on the public profile",
        }),
      ).toHaveLength(step === 0 ? 1 : 0);
      expect(
        screen.queryAllByRole("list", { name: "Saved photos" }),
      ).toHaveLength(resumed && step !== 1 ? 1 : 0);
      expect(screen.queryAllByText("workshop.jpg")).toHaveLength(
        resumed && step !== 1 ? 1 : 0,
      );
      expect(
        screen.queryAllByRole("button", { name: /^Submit\b/i }),
      ).toHaveLength(step === 2 ? 1 : 0);
      if (step === 2) break;
      if (step === 1) {
        fireEvent.click(
          screen.getByRole("radio", { name: /Physical Automotive Shop/ }),
        );
        fireEvent.click(
          screen.getByRole("checkbox", { name: "General mechanics" }),
        );
      }
      for (const [key, value] of Object.entries(fields[step]!)) {
        fireEvent.change(document.getElementById("application-" + key)!, {
          target: { value },
        });
      }
      fireEvent.click(
        screen.getByRole("button", {
          name: step === 1 ? "Review" : "Continue",
        }),
      );
    }
  },
);
