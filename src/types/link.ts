export type AppCategory =
  | "Products"
  | "AI & Career"
  | "Learning"
  | "Data & Insights"
  | "Client & Brand"
  | "Utilities";

export type AppStatus = "live" | "internal" | "legacy";

/** Where the directory list came from: the Vercel API, Firestore, or the static registry. */
export type LinksSource = "vercel" | "firestore" | "registry";

export type Link = {
  id: string;
  name: string;
  url: string;
  repoUrl?: string;
  repoName?: string;
  description: string;
  category?: AppCategory | string;
  status?: AppStatus;
  language?: string;
  stack?: string[];
  tag?: string;
  featured?: boolean;
  pushedAt?: string;
  monogram?: string;
  /** Set when the app comes from a project in the Vercel account. */
  vercelProjectId?: string;
  /** Hidden apps are left out of the public index (admins still see them). */
  hidden?: boolean;
  /** A new Vercel project nobody has approved or hidden yet (it is also hidden). */
  pending?: boolean;
  createdAt: number;
  updatedAt: number;
  order: number;
};

export type CreateLinkDto = Omit<Link, "id" | "createdAt" | "updatedAt">;

export type UpdateLinkDto = Partial<CreateLinkDto> & { id: string };

export const APP_CATEGORIES: AppCategory[] = [
  "Products",
  "AI & Career",
  "Learning",
  "Data & Insights",
  "Client & Brand",
  "Utilities",
];
