import { useConfigureSuggestions } from "@copilotkit/react-core/v2";

export const useExampleSuggestions = () => {
  useConfigureSuggestions({
    suggestions: [
      {
        title: "What's for lunch today?",
        message: "What is on the mensa menu today?",
      },
      {
        title: "Sports this week",
        message: "Show me the university sports schedule for this week.",
      },
      {
        title: "Register for a sport",
        message:
          "I want to register for a sports activity. Show me what's available and help me send a registration email.",
      },
      {
        title: "My Moodle courses",
        message: "Show me my enrolled Moodle courses.",
      },
      {
        title: "Upcoming deadlines",
        message: "What Moodle assignments or deadlines do I have coming up?",
      },
      {
        title: "Campus events",
        message: "What events are happening on campus?",
      },
      {
        title: "Toggle theme",
        message: "Toggle the app theme.",
      },
    ],
    available: "always",
  });
};
