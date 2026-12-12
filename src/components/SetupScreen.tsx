import { BrandMark } from './public/BrandMark'

/**
 * A production build without the two Supabase values: never show a broken site,
 * sample data or a pretend dashboard. Tell the site owner exactly what to add.
 */
export function SetupScreen() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-band px-5">
      <div className="panel w-full max-w-lg p-8 text-center shadow-soft sm:p-10">
        <BrandMark className="mx-auto h-11 w-11" />
        <h1 className="mt-6 text-[26px]">This website isn’t connected to its database yet.</h1>
        <p className="mt-4 text-[16px] leading-relaxed text-ink-muted">
          Site owner: add <code className="rounded bg-band px-1.5 py-0.5 text-[14px] text-ink">VITE_SUPABASE_URL</code> and{' '}
          <code className="rounded bg-band px-1.5 py-0.5 text-[14px] text-ink">VITE_SUPABASE_ANON_KEY</code> to your hosting
          environment variables, then redeploy.
        </p>
      </div>
    </main>
  )
}
