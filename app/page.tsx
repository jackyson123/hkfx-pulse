import Dashboard from "@/components/Dashboard";
import { getRates } from "@/lib/hkma";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const payload = await getRates();
  return <Dashboard initial={payload} />;
}
