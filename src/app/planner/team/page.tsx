import type { Metadata } from "next";
import { TeamDirectory } from "@/components/planner/team-directory";

export const metadata: Metadata = { title: "Team", description: "Manage your staff, planning roles and private monthly check-ins." };

export default function Page() { return <TeamDirectory />; }
