export const dynamic = 'force-dynamic';
import { getServerSessionHelper } from "../lib/auth-server";
import LandingPage from "../components/LandingPage";
import Dashboard from "./components/Dashboard";

export default async function Home() {
  const { session } = await getServerSessionHelper();

  if (session?.user) {
    // User is authenticated - show dashboard
    // Map NextAuth user to Dashboard user interface
    const dashboardUser = {
      id: (session.user as any).id || undefined,
      first_name: session.user.first_name || session.user.name?.split(' ')[0] || null,
      last_name: session.user.last_name || session.user.name?.split(' ')[1] || null,
      email: session.user.email,
      image: session.user.image,
    };
    return <Dashboard user={dashboardUser} />;
  }

  // User is not authenticated - show landing page
  return <LandingPage />;
}



