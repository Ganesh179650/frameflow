import type { Preview } from "@storybook/react";
import "../src/app/globals.css";

const preview: Preview = {
  parameters: {
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } },
    backgrounds: { default: "dark" },
    a11y: { test: "error" },
  },
  initialGlobals: { theme: "dark" },
  decorators: [
    (Story) => (
      <div className="dark min-h-screen bg-background p-8 text-foreground">
        <Story />
      </div>
    ),
  ],
};

export default preview;
