import type { Metadata } from 'next';
import './globals.css';
import ReduxProvider from '../components/ReduxProvider';

export const metadata: Metadata = {
  title: 'Teacher Meeting Scheduler & Attendance Management',
  description: 'Automate Google Calendar scheduling, Meet link generation, email notifications, and detailed attendance reports.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">
        <ReduxProvider>{children}</ReduxProvider>
      </body>
    </html>
  );
}
