import { AdminShell } from "../_components/AdminShell";

// Every admin screen except sign-in sits inside the menu and tab bar.
// TODO (with Better Auth): check the owner is signed in here, and send
// everyone else to /admin/sign-in.
export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
