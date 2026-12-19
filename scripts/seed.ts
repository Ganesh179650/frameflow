/**
 * Idempotent seed script — `npm run seed`
 * Creates (or tops up) a demo organisation with clients, projects, tasks and
 * UI review items. Safe to run repeatedly.
 */
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";

// Load .env.local manually so this script works outside Next.js
const envPath = path.resolve(process.cwd(), ".env.local");
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !line.trim().startsWith("#")) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
}

import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import connectDB from "../src/lib/db";
import { Organization, User } from "../src/models/organization";
import { Client } from "../src/models/client";
import { Project } from "../src/models/project";
import { Task } from "../src/models/task";
import { ReviewItem } from "../src/models/review-item";
import { generateInviteCode } from "../src/lib/password";

const DEMO_ORG_NAME = "Northwind Digital";
const DEMO_EMAIL = "demo@frameflow.app";
const DEMO_PASSWORD = "Demo1234!";
const MEMBER_EMAIL = "dev@frameflow.app";
const MEMBER_PASSWORD = "Member123!";

const day = 24 * 60 * 60 * 1000;
const now = Date.now();

function daysAgo(n: number): Date {
  return new Date(now - n * day);
}
function daysAhead(n: number): Date {
  return new Date(now + n * day);
}

const CLIENTS = [
  { name: "Acme Retail", contactName: "Priya Nair", email: "priya@acmeretail.com" },
  { name: "Bluepeak Fitness", contactName: "Tom Okafor", email: "tom@bluepeak.fit" },
  { name: "Cascade Bank", contactName: "Elena Marsh", email: "elena@cascade.bank" },
  { name: "Driftwood Hotels", contactName: "Sam Whitfield", email: "sam@driftwood.io" },
  { name: "Everline Legal", contactName: "Ruth Adeyemi", email: "ruth@everline.legal" },
  { name: "Fern & Field", contactName: "June Park", email: "june@fernfield.shop" },
  { name: "Glasswing Media", contactName: "Omar Haddad", email: "omar@glasswing.tv" },
  { name: "Harbor & Main", contactName: "Clara Beaumont", email: "clara@harbormain.com" },
];

type ProjectStatus = "planning" | "in-progress" | "in-review" | "on-hold" | "done";
type Health = "on-track" | "at-risk" | "off-track";

const PROJECT_TEMPLATES: Array<{ name: string; status: ProjectStatus; health: Health; progress: number }> = [
  { name: "Acme storefront redesign", status: "in-progress", health: "on-track", progress: 62 },
  { name: "Bluepeak member portal", status: "in-progress", health: "at-risk", progress: 41 },
  { name: "CascadeBank secure login", status: "in-review", health: "on-track", progress: 85 },
  { name: "Driftwood booking engine", status: "in-progress", health: "off-track", progress: 33 },
  { name: "Everline client dashboard", status: "planning", health: "on-track", progress: 12 },
  { name: "FernField product catalogue", status: "in-progress", health: "on-track", progress: 74 },
  { name: "Glasswing streaming site", status: "done", health: "on-track", progress: 100 },
  { name: "HarborMain marketing site", status: "in-review", health: "at-risk", progress: 78 },
  { name: "Acme mobile app v2", status: "in-progress", health: "at-risk", progress: 48 },
  { name: "Bluepeak class scheduler", status: "done", health: "on-track", progress: 100 },
  { name: "CascadeBank onboarding flow", status: "planning", health: "on-track", progress: 8 },
  { name: "Driftwood loyalty programme", status: "on-hold", health: "at-risk", progress: 22 },
  { name: "FernField checkout revamp", status: "in-review", health: "on-track", progress: 91 },
  { name: "Glasswing CMS migration", status: "in-progress", health: "off-track", progress: 29 },
];

const TASK_TITLES: Array<[string, "todo" | "in-progress" | "review" | "done", "low" | "medium" | "high"]> = [
  ["Design homepage hero section", "done", "high"],
  ["Implement product listing grid", "done", "medium"],
  ["Fix contrast on checkout CTA", "review", "high"],
  ["Add empty states to dashboard", "todo", "medium"],
  ["Wire up search autocomplete", "in-progress", "high"],
  ["Write API integration tests", "todo", "low"],
  ["Update design tokens to v2", "in-progress", "medium"],
  ["Accessibility audit pass 1", "review", "high"],
  ["Migrate legacy CSS to Tailwind", "todo", "medium"],
  ["Build onboarding email templates", "done", "low"],
  ["Implement drag-and-drop kanban", "in-progress", "high"],
  ["Add loading skeletons to tables", "todo", "medium"],
  ["Fix mobile nav overflow at 360px", "review", "high"],
  ["Create client status report template", "done", "medium"],
  ["Refactor review status workflow", "in-progress", "medium"],
  ["Add keyboard shortcuts to board", "todo", "low"],
  ["Polish dark theme surfaces", "in-progress", "medium"],
  ["Set up error tracking (Sentry)", "done", "low"],
  ["Implement bulk task actions", "review", "high"],
  ["Write e2e tests for auth flow", "todo", "medium"],
];

const REVIEW_ITEMS: Array<[string, "low" | "medium" | "high" | "critical", "open" | "in-progress" | "resolved" | "wont-fix", string]> = [
  ["PricingTable", "high", "open", "Price toggle jumps layout on mobile — columns reflow and CTA moves below fold."],
  ["NavBar", "medium", "in-progress", "Mobile hamburger overlaps logo at 360px width; needs safe-area padding."],
  ["CheckoutForm", "critical", "open", "Card number field lacks inputmode=numeric — mobile users get full keyboard."],
  ["ProjectCard", "low", "resolved", "Hover shadow too subtle in light theme; bump elevation one step."],
  ["DashboardChart", "medium", "open", "Tooltip truncates project names longer than 20 chars."],
  ["AuthModal", "high", "in-progress", "Error messages announce to screen readers twice — dedupe aria-live."],
  ["TaskBoard", "medium", "open", "Column headers don't indicate drop targets for keyboard users."],
  ["SettingsPage", "low", "resolved", "Save button stays enabled with no changes; disable until dirty."],
  ["ReviewList", "high", "open", "Severity badges have poor contrast in dark mode (danger on dark red)."],
  ["Footer", "low", "resolved", "Social icons missing aria-labels."],
  ["HeroSection", "critical", "open", "H1 is 28px on mobile — below readable minimum for hero copy."],
  ["FilterBar", "medium", "in-progress", "Active filter chips don't wrap on narrow screens."],
  ["ProfileMenu", "medium", "open", "Menu doesn't close on Escape when focus is inside search input."],
  ["DataTable", "high", "open", "Sticky header z-index collides with dropdown menus."],
  ["EmptyState", "low", "resolved", "Illustration placeholder is generic inbox — replace with product-specific art."],
  ["NotificationBell", "medium", "open", "Unread dot has no text alternative for screen readers."],
  ["UploadDropzone", "high", "in-progress", "Drag-over state only visible via cursor change — needs border style."],
  ["DatePicker", "medium", "open", "Past dates selectable for deadline fields."],
  ["KanbanCard", "low", "resolved", "Assignee avatar stack overflows card on small widths."],
  ["ReportPreview", "medium", "open", "Markdown export loses bold formatting for section headers."],
];

async function main() {
  await connectDB();
  console.log("Connected to MongoDB");

  // --- Demo organisation ---
  let org = await Organization.findOne({ name: DEMO_ORG_NAME });
  if (!org) {
    org = await Organization.create({ name: DEMO_ORG_NAME, inviteCode: generateInviteCode() });
    console.log(`Created org: ${org.name}`);
  } else {
    console.log(`Org exists: ${org.name}`);
  }
  const orgId = org._id;

  // --- Users ---
  const adminHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  const memberHash = await bcrypt.hash(MEMBER_PASSWORD, 12);
  let admin = await User.findOne({ email: DEMO_EMAIL });
  if (!admin) {
    admin = await User.create({
      name: "Alex Morgan", email: DEMO_EMAIL, passwordHash: adminHash, role: "admin", organization: orgId,
    });
    console.log(`Created admin: ${DEMO_EMAIL}`);
  }
  let member = await User.findOne({ email: MEMBER_EMAIL });
  if (!member) {
    member = await User.create({
      name: "Jordan Lee", email: MEMBER_EMAIL, passwordHash: memberHash, role: "member", organization: orgId,
    });
    console.log(`Created member: ${MEMBER_EMAIL}`);
  }
  const users = [admin!, member!];

  // --- Clients ---
  const clientIds: mongoose.Types.ObjectId[] = [];
  for (const c of CLIENTS) {
    const existing = await Client.findOne({ organization: orgId, name: c.name });
    const client = existing ?? (await Client.create({ ...c, organization: orgId }));
    clientIds.push(client._id);
  }
  console.log(`Clients ready: ${clientIds.length}`);

  // --- Projects ---
  const projectIds: mongoose.Types.ObjectId[] = [];
  for (let i = 0; i < PROJECT_TEMPLATES.length; i++) {
    const p = PROJECT_TEMPLATES[i];
    const deadline = p.status === "done" ? daysAgo(5 + (i % 20)) : daysAhead(7 + ((i * 9) % 60));
    const existing = await Project.findOne({ organization: orgId, name: p.name });
    const project = existing ?? (await Project.create({
      name: p.name,
      description: `${p.name} — client engagement managed in Frameflow.`,
      client: clientIds[i % clientIds.length],
      status: p.status,
      health: p.health,
      progress: p.progress,
      deadline,
      members: users.map((u) => u._id),
      organization: orgId,
    }));
    projectIds.push(project._id);
  }
  console.log(`Projects ready: ${projectIds.length}`);

  // --- Tasks ---
  let taskCount = 0;
  for (let i = 0; i < 60; i++) {
    const [title, status, priority] = TASK_TITLES[i % TASK_TITLES.length];
    const project = projectIds[i % projectIds.length];
    const due = status === "done" ? daysAgo(1 + (i % 30)) : i % 7 === 0 ? daysAgo(i % 5) : daysAhead(1 + ((i * 3) % 21));
    const exists = await Task.findOne({ organization: orgId, project, title });
    if (!exists) {
      await Task.create({
        title: `${title} (${projectIds.indexOf(project) + 1})`,
        description: `Task derived from real agency workflow: ${title.toLowerCase()}.`,
        project,
        status,
        priority,
        assignee: users[i % users.length]._id,
        dueDate: due,
        organization: orgId,
      });
      taskCount++;
    }
  }
  console.log(`Tasks created this run: ${taskCount}`);

  // --- Review items ---
  let reviewCount = 0;
  for (let i = 0; i < REVIEW_ITEMS.length; i++) {
    const [component, severity, status, description] = REVIEW_ITEMS[i];
    const project = projectIds[i % projectIds.length];
    const exists = await ReviewItem.findOne({ organization: orgId, project, component, description });
    if (!exists) {
      await ReviewItem.create({
        project,
        component,
        description,
        severity,
        status,
        reporter: users[i % users.length]._id,
        organization: orgId,
      });
      reviewCount++;
    }
  }
  console.log(`Review items created this run: ${reviewCount}`);

  const totals = {
    clients: await Client.countDocuments({ organization: orgId }),
    projects: await Project.countDocuments({ organization: orgId }),
    tasks: await Task.countDocuments({ organization: orgId }),
    reviews: await ReviewItem.countDocuments({ organization: orgId }),
  };
  console.log("Seed complete:", totals);
  console.log(`Login: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
  console.log(`Member: ${MEMBER_EMAIL} / ${MEMBER_PASSWORD}`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
