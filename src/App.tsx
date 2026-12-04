import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import Auth from "./components/Auth";
import AgentTest from "./components/AgentTest";
import { testKhataAgent } from "./testKhataAgent";

function App() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);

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

        <AgentTest />
      </div>
    </>
  );
}

export default App;
