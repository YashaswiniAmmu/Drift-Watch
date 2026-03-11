export const C = {
  bg: "#0A0A0B",
  surface: "#141417",
  border: "#232328",
  text: "#FFFFFF",
  muted: "#8E8E93",
  accent: "#007AFF",
  purple: "#AF52DE",
  green: "#34C759",
  red: "#FF3B30",
  amber: "#FF9500",
  orange: "#FF9500",
  sub: "#636366"
};

export const SUBJECTS_LIST = ["Mathematics", "Physics", "Chemistry", "Biology", "English", "History", "Geography", "Computer Science", "Economics"];

export const TOPICS_MAP: Record<string, string[]> = {
  "Mathematics": ["Algebra", "Calculus", "Geometry", "Statistics", "Probability", "Trigonometry"],
  "Physics": ["Mechanics", "Thermodynamics", "Optics", "Electromagnetism", "Waves", "Modern Physics"],
  "Chemistry": ["Organic Chemistry", "Inorganic Chemistry", "Physical Chemistry", "Electrochemistry", "Polymers"],
  "Biology": ["Cell Biology", "Genetics", "Evolution", "Ecology", "Human Physiology", "Plant Biology"],
  "English": ["Grammar", "Literature", "Writing", "Comprehension", "Poetry", "Communication"],
  "History": ["Ancient History", "Medieval History", "Modern History", "World Wars", "Indian History"],
  "Geography": ["Physical Geography", "Human Geography", "Maps", "Climate", "Resources"],
  "Computer Science": ["Programming", "Data Structures", "Algorithms", "Databases", "Networking", "AI"],
  "Economics": ["Microeconomics", "Macroeconomics", "Finance", "Trade", "Development Economics"],
};

export const YOUTUBE_LINKS = [
  { id: "LwC9S7n6v8A", title: "Algebra Basics: What Is Algebra?", subject: "Mathematics" },
  { id: "H6u0VBqDrQ8", title: "Calculus 1 Full College Course", subject: "Mathematics" },
  { id: "b1u68S8S5S0", title: "Physics - Mechanics: Newton's Laws", subject: "Physics" },
  { id: "X3u0VBqDrQ8", title: "Organic Chemistry Introduction", subject: "Chemistry" },
  { id: "8u0VBqDrQ8", title: "Introduction to Cell Biology", subject: "Biology" },
  { id: "9u0VBqDrQ8", title: "English Grammar Course For Beginners", subject: "English" },
  { id: "1u0VBqDrQ8", title: "Python Programming for Beginners", subject: "Computer Science" },
  { id: "2u0VBqDrQ8", title: "Macroeconomics- Everything You Need to Know", subject: "Economics" },
  { id: "3u0VBqDrQ8", title: "World History: Ancient Civilizations", subject: "History" },
  { id: "4u0VBqDrQ8", title: "Physical Geography: The Earth's Crust", subject: "Geography" },
  { id: "5u0VBqDrQ8", title: "Microeconomics Basics", subject: "Economics" },
  { id: "6u0VBqDrQ8", title: "Modern Physics: Quantum Mechanics", subject: "Physics" },
  { id: "7u0VBqDrQ8", title: "Data Structures & Algorithms", subject: "Computer Science" },
];

export const THEMES = {
  dark: {
    bg: "#0A0A0B",
    surface: "#141417",
    border: "#232328",
    text: "#FFFFFF",
    muted: "#8E8E93",
    card: "#1C1C1E",
    input: "#1C1C1E",
    accent: "#007AFF",
  },
  light: {
    bg: "#F5F5F7",
    surface: "#FFFFFF",
    border: "#E5E5E7",
    text: "#1D1D1F",
    muted: "#86868B",
    card: "#FFFFFF",
    input: "#F5F5F7",
    accent: "#007AFF",
  }
};

export const AVATARS = ["🧑‍🎓", "👩‍🎓", "🧑‍💻", "👩‍💻", "🧑‍🔬", "👩‍🔬", "🧑‍🏫", "👩‍🏫", "🦊", "🐬", "🦁", "🌟"];

export const BADGES_DEF = [
  { id: "streak3", icon: "🔥", name: "3-Day Streak", desc: "Complete quizzes 3 days in a row" },
  { id: "streak7", icon: "⚡", name: "Week Warrior", desc: "7-day consecutive quiz streak" },
  { id: "perfect", icon: "⭐", name: "Perfect Score", desc: "100% on any quiz" },
  { id: "comeback", icon: "💪", name: "Comeback Kid", desc: "Pass after a failed attempt" },
  { id: "explorer", icon: "🗺️", name: "Topic Explorer", desc: "Attempt quizzes in 3 topics" },
  { id: "scholar", icon: "🎓", name: "AI Scholar", desc: "Use AI tutor 5 times" },
];
