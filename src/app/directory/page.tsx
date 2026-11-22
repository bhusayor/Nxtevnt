import type { Metadata } from "next";
import { DirectoryPage } from "@/components/landing/directory-page";

export const metadata: Metadata = { title: { absolute: "Find planners & vendors | NXTEVNT Directory" }, description: "Explore planners and vendors, browse their services and find the people for your next event." };
export default function Page() { return <DirectoryPage />; }
