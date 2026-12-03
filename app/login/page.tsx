import { Suspense } from "react";
import { signIn, signUp } from "./actions";

type SP = Promise<{ error?: string; message?: string; next?: string }>;

const input = "w-full rounded-xl bg-white px-4 py-3 ring-1 ring-navy/15 outline-none focus:ring-2 focus:ring-clay";

async function LoginForms({ searchParams }: { searchParams: SP }) {
  const { error, message, next = "/" } = await searchParams;
  return (
    <>
      {error && <p className="mb-6 rounded-xl bg-red-50 text-red-700 px-4 py-3">{error}</p>}
      {message && <p className="mb-6 rounded-xl bg-grass/10 text-grass px-4 py-3">{message}</p>}
      <div className="grid gap-6 sm:grid-cols-2">
        <form action={signIn} className="rounded-2xl bg-white p-6 ring-1 ring-navy/10 space-y-3">
          <h2 className="text-xl font-black">Log in</h2>
          <input type="hidden" name="next" value={next} />
          <input name="email" type="email" required placeholder="Email" className={input} />
          <input name="password" type="password" required placeholder="Password" className={input} />
          <button className="w-full rounded-full bg-navy text-chalk py-3 font-bold">Log in</button>
        </form>
        <form action={signUp} className="rounded-2xl bg-white p-6 ring-1 ring-navy/10 space-y-3">
          <h2 className="text-xl font-black">Create an account</h2>
          <input type="hidden" name="next" value={next} />
          <input name="name" required placeholder="Your name" className={input} />
          <input name="email" type="email" required placeholder="Email" className={input} />
          <input name="password" type="password" required minLength={6} placeholder="Password (6+ characters)" className={input} />
          <button className="w-full rounded-full bg-clay text-white py-3 font-bold">Sign up</button>
        </form>
      </div>
    </>
  );
}

export default function LoginPage({ searchParams }: { searchParams: SP }) {
  return (
    <div className="max-w-3xl mx-auto px-4 py-14">
      <h1 className="text-4xl font-black mb-8">Welcome to Diamond HQ</h1>
      <Suspense fallback={null}><LoginForms searchParams={searchParams} /></Suspense>
    </div>
  );
}
