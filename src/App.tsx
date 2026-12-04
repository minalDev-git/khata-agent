import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import Auth from "./components/Auth";
import AgentTest from "./components/AgentTest";
import { testKhataAgent } from "./testKhataAgent";
import Customers from "./components/Customers";

function App() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState<"agent" | "customers">("agent");

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error(error);
      }

      setSession(data.session);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function signOut() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Sign out error:", error);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Loading...
      </div>
    );
  }

  if (!session) {
    return <Auth />;
  }
  return (
    <>
      <div>
        <div className="flex items-center justify-between border-b p-4">
          <p className="text-sm">Signed in as {session.user.email}</p>

          <button onClick={signOut} className="rounded-md border px-4 py-2">
            Sign out
          </button>
          <button onClick={() => testKhataAgent()}>Test Khata Agent</button>
        </div>

        <div className="border-b bg-white">
          <div className="mx-auto flex max-w-5xl gap-4 px-6">
            <button
              onClick={() => setActiveView("agent")}
              className={`border-b-2 px-4 py-3 text-sm font-medium ${
                activeView === "agent"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-900"
              }`}
            >
              Khata Agent
            </button>

            <button
              onClick={() => setActiveView("customers")}
              className={`border-b-2 px-4 py-3 text-sm font-medium ${
                activeView === "customers"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-900"
              }`}
            >
              Customers
            </button>
          </div>
        </div>

        {activeView === "agent" ? <AgentTest /> : <Customers />}
      </div>
    </>
  );
}

export default App;
