import { z } from "zod";
import { useTheme } from "@/hooks/use-theme";

import {
  useComponent,
  useFrontendTool,
  useHumanInTheLoop,
  useDefaultRenderTool,
} from "@copilotkit/react-core/v2";

import {
  PieChart,
  PieChartProps,
} from "@/components/generative-ui/charts/pie-chart";
import {
  BarChart,
  BarChartProps,
} from "@/components/generative-ui/charts/bar-chart";
import { MeetingTimePicker } from "@/components/generative-ui/meeting-time-picker";
import { EmailConfirmation } from "@/components/generative-ui/email-confirmation";
import { ToolReasoning } from "@/components/tool-rendering";

export const useGenerativeUIExamples = () => {
  const { theme, setTheme } = useTheme();

  // HiTL: sports registration email approval
  useHumanInTheLoop({
    name: "confirm_sports_email",
    description:
      "Show the drafted sports registration email to the user and wait for approval before sending.",
    parameters: z.object({
      to: z.string().describe("Recipient email address"),
      from_address: z.string().describe("Sender email address"),
      subject: z.string().describe("Email subject line"),
      body: z.string().describe("Full email body"),
      sport_title: z.string().describe("Name of the sport"),
    }),
    render: ({ respond, status, args }) => (
      <EmailConfirmation
        respond={respond}
        status={status}
        to={args?.to ?? ""}
        from_address={args?.from_address ?? ""}
        subject={args?.subject ?? ""}
        body={args?.body ?? ""}
        sport_title={args?.sport_title ?? ""}
      />
    ),
  });

  // HiTL: generic meeting scheduler (kept from template)
  useHumanInTheLoop({
    name: "scheduleTime",
    description: "Use human-in-the-loop to schedule a meeting with the user.",
    parameters: z.object({
      reasonForScheduling: z
        .string()
        .describe("Reason for scheduling, very brief - 5 words."),
      meetingDuration: z.number().describe("Duration of the meeting in minutes"),
    }),
    render: ({ respond, status, args }) => (
      <MeetingTimePicker status={status} respond={respond} {...args} />
    ),
  });

  // Controlled Generative UI
  useComponent({
    name: "pieChart",
    description: "Controlled Generative UI that displays data as a pie chart.",
    parameters: PieChartProps,
    render: PieChart,
  });

  useComponent({
    name: "barChart",
    description: "Controlled Generative UI that displays data as a bar chart.",
    parameters: BarChartProps,
    render: BarChart,
  });

  // Default tool card renderer
  const ignoredTools = ["render_a2ui", "generate_a2ui", "log_a2ui_event"];
  useDefaultRenderTool({
    render: ({ name, status, parameters }) => {
      if (ignoredTools.includes(name)) return <></>;
      return <ToolReasoning name={name} status={status} args={parameters} />;
    },
  });

  // Frontend tool: toggle theme
  useFrontendTool(
    {
      name: "toggleTheme",
      description: "Frontend tool for toggling the theme of the app.",
      parameters: z.object({}),
      handler: async () => {
        const isDark = document.documentElement.classList.contains("dark");
        setTheme(isDark ? "light" : "dark");
      },
    },
    [theme, setTheme],
  );
};
