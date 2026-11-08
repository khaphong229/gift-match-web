import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import type { NextFetchEvent, NextRequest } from 'next/server';

const isProtectedRoute = createRouteMatcher(['/dashboard(.*)']);

export default async function proxy(request: NextRequest, event: NextFetchEvent) {
  return await clerkMiddleware(async (auth, req) => {
    if (isProtectedRoute(req)) {
      const signInUrl = new URL('/sign-in', req.url);

      await auth.protect({
        unauthenticatedUrl: signInUrl.toString(),
      });
    }
  })(request, event);
}

export const config = {
  // Match all pathnames except for
  // - … if they start with `/_next`, `/_vercel` or `monitoring`
  // - … the ones containing a dot (e.g. `favicon.ico`)
  matcher: '/((?!_next|_vercel|monitoring|api|.*\\..*).*)',
};
