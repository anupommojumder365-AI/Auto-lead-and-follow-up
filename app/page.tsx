import { authenticated } from "@/lib/auth";
import Dashboard from "@/components/Dashboard";
import Login from "@/components/Login";
export const dynamic = "force-dynamic";
export default async function Page() {
  return (await authenticated()) ? <Dashboard /> : <Login />;
}
