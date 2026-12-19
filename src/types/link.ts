export type AppCategory =
  | "Products"
  | "AI & Career"
  | "Learning"
  | "Client & Brand"
  | "Utilities";

export type AppStatus = "live" | "internal" | "legacy";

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
  "Client & Brand",
  "Utilities",
];
