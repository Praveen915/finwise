import { redirect } from 'next/navigation';

// The root URL redirects to /login.
// If the user has a valid JWT cookie, middleware.js will redirect
// them from /login to /dashboard automatically.
export default function RootPage() {
  redirect('/login');
}
