import {
  expensetrackerss,
  groupchatss,
  nymss,
  reacttshirtss,
  springapiss,
} from "../components/assets";

export const BUNDLED_PROJECT_IMAGES = {
  nymss,
  groupchatss,
  expensetrackerss,
  reacttshirtss,
  springapiss,
};

export const BUNDLED_IMAGE_OPTIONS = [
  { key: "nymss", label: "Notes You Make (bundled)" },
  { key: "groupchatss", label: "Group Chat App (bundled)" },
  { key: "expensetrackerss", label: "Expense Tracker App (bundled)" },
  { key: "reacttshirtss", label: "Shirt Shop Order App (bundled)" },
  { key: "springapiss", label: "Spring Boot REST API (bundled)" },
];

export const LINK_TYPE_OPTIONS = [
  { value: "github", label: "GitHub (GitHub icon)", defaultText: "GitHub" },
  { value: "live", label: "Live Project (No icon)", defaultText: "Live" },
  { value: "npm", label: "npm Package (npm icon)", defaultText: "npm" },
  { value: "playstore", label: "Play Store (Play Store icon)", defaultText: "Play Store" },
  { value: "demo", label: "Demo (Website icon)", defaultText: "Demo" },
  { value: "custom", label: "Custom Link (No icon)", defaultText: "View Link" },
];

export const DEFAULT_PROJECTS = [
  {
    id: "notes-you-make",
    title: "Notes You Make App",
    description:
      "work below android 10 version,The Notes You Make app is an Android application designed for note-taking, organizing notes into folders, and creating drawings. It provides a user-friendly interface with features such as saving, reading mode, options menu, and folder creation. Users can also draw and paint within the app, and there is a settings menu for sorting, drawing, and other configurations. Additionally, the app supports a floating window with functions for adjusting opacity, taking screenshots, and creating new folders.",
    imageKey: "nymss",
    imagePath: "",
    imageUrl: "",
    visible: true,
    links: [
      {
        type: "playstore",
        label: "PlayStore Link",
        url: "https://play.google.com/store/apps/details?id=com.spnkowncomp.notesyoumake&pcampaignid=web_share",
      },
    ],
  },
  {
    id: "group-chat-app",
    title: "GROUP CHAT APP (Backend Preferences)",
    description:
      "The Group Chat app is a web-based platform for real-time communication with authentication and group management capabilities. It allows users to create and join chat rooms, send messages, and receive notifications. The app is built using Node.js with Express.js for the backend, utilizing technologies such as Bcrypt for password encryption, JSONWebToken for authentication, and WebSocket for real-time chat functionality. It also includes features for multimedia sharing, user group creation, and admin controls.",
    imageKey: "groupchatss",
    imagePath: "",
    imageUrl: "",
    visible: true,
    links: [
      {
        type: "github",
        label: "GitHub",
        url: "https://github.com/ShivpujanKr-NITJsr/GroupChatApp",
      },
    ],
  },
  {
    id: "expense-tracker-app",
    title: "EXPENSE TRACKER APP (Backend Preferences)",
    description:
      "The Expense Tracker app is a web application for managing personal expenses with premium features. It allows users to track their expenses, categorize them, and view spending trends. Premium users have access to additional features such as leaderboards, advanced analytics, and expense history tracking. The app is built using Node.js with Express.js for the backend and MongoDB for data storage. It includes authentication features, password encryption, and integration with payment gateways for premium subscriptions.",
    imageKey: "expensetrackerss",
    imagePath: "",
    imageUrl: "",
    visible: true,
    links: [
      {
        type: "github",
        label: "GitHub",
        url: "https://github.com/ShivpujanKr-NITJsr/NoSqlExpenseTrackerApp",
      },
    ],
  },
  {
    id: "shirt-shop-order-app",
    title: "SHIRT SHOP ORDER APP (REACT-APP)",
    description:
      "The Shirt Shop Order app is a React-based web application for managing orders in a shirt shop. It allows users to browse available shirt designs, select sizes and quantities, and place orders. The app includes features such as user authentication, order tracking, and inventory management. It is built using React.js for the frontend and CSS for styling. The app provides a user-friendly interface with intuitive navigation and responsive design.",
    imageKey: "reacttshirtss",
    imagePath: "",
    imageUrl: "",
    visible: true,
    links: [
      {
        type: "github",
        label: "GitHub",
        url: "https://github.com/ShivpujanKr-NITJsr/React-Shirt-Shop-order-App",
      },
    ],
  },
  {
    id: "spring-boot-rest-api",
    title: "Rest Api Using Spring Boot Jpa Mysql",
    description:
      "A showcase of learning achievements (Tested by Postman), RestApiUsingSpringBootJpaMysql demonstrates mastery in developing RESTful APIs using Spring Boot, JPA, and MySQL. Explore the codebase to witness a learner's journey towards becoming a proficient backend developer.",
    imageKey: "springapiss",
    imagePath: "",
    imageUrl: "",
    visible: true,
    links: [
      {
        type: "github",
        label: "GitHub",
        url: "https://github.com/ShivpujanKr-NITJsr/RestApiUsingSpringBootJpaMysql",
      },
    ],
  },
];

export function resolveProjectImageSrc(project) {
  if (!project) return "";
  if (project.imagePath) {
    return `/api/project-media?kind=image&id=${encodeURIComponent(project.id)}${
      project.updatedAt ? `&v=${encodeURIComponent(project.updatedAt)}` : ""
    }`;
  }
  if (project.imageUrl) {
    return project.imageUrl;
  }
  if (project.imageKey && BUNDLED_PROJECT_IMAGES[project.imageKey]) {
    return BUNDLED_PROJECT_IMAGES[project.imageKey];
  }
  return "";
}

export function resolveProjectVideoSrc(project) {
  if (!project) return "";
  if (project.videoPath) {
    return `/api/project-media?kind=video&id=${encodeURIComponent(project.id)}${
      project.updatedAt ? `&v=${encodeURIComponent(project.updatedAt)}` : ""
    }`;
  }
  if (project.videoUrl) {
    return project.videoUrl;
  }
  return "";
}

export function getVideoEmbedInfo(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();

    // YouTube
    if (host.includes("youtube.com") || host === "youtu.be") {
      let videoId = "";
      if (host === "youtu.be") {
        videoId = parsed.pathname.slice(1).split("/")[0];
      } else if (parsed.pathname.startsWith("/embed/")) {
        videoId = parsed.pathname.split("/embed/")[1]?.split("/")[0] || "";
      } else if (parsed.pathname.startsWith("/shorts/")) {
        videoId = parsed.pathname.split("/shorts/")[1]?.split("/")[0] || "";
      } else {
        videoId = parsed.searchParams.get("v") || "";
      }
      if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
        return {
          provider: "youtube",
          id: videoId,
          embedUrl: `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`,
          loopEmbedUrl: `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&loop=1&playlist=${videoId}&controls=0&rel=0`,
          thumbUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
        };
      }
    }

    // Vimeo
    if (host.includes("vimeo.com")) {
      const match = parsed.pathname.match(/\/(\d+)/);
      if (match && match[1]) {
        const videoId = match[1];
        return {
          provider: "vimeo",
          id: videoId,
          embedUrl: `https://player.vimeo.com/video/${videoId}?autoplay=1`,
          loopEmbedUrl: `https://player.vimeo.com/video/${videoId}?autoplay=1&muted=1&loop=1&background=1`,
          thumbUrl: "",
        };
      }
    }
  } catch (_err) {
    return null;
  }
  return null;
}
