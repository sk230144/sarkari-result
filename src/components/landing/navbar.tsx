import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { AccountMenu } from "@/components/auth/account-menu";
import { HeaderNav } from "@/components/header/header-nav";
import { NotificationBell } from "@/components/header/notification-bell";
import { InterviewHistoryButton } from "@/components/header/interview-history-button";
import { PaymentsButton } from "@/components/header/payments-button";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export function Navbar() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-[var(--color-c-surface-15)] bg-[var(--color-c-canvas-deep)]/90 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 max-[359px]:gap-2 max-[359px]:px-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3 max-[359px]:gap-2 sm:gap-10">
          <Link href="/" aria-label="jobalert24 home" className="shrink-0">
            {/* Phones get the mark alone so the links fit on the same row.
                The wrappers carry the visibility: Logo's own inline-flex would
                override a "hidden" passed into it. */}
            <span className="hidden sm:inline-flex">
              <Logo markClassName="h-9 w-9" />
            </span>
            <span className="inline-flex sm:hidden">
              <Logo markClassName="h-9 w-9" showWordmark={false} />
            </span>
          </Link>
          <HeaderNav />
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <ThemeToggle />
          <span className="hidden sm:contents">
            <InterviewHistoryButton />
            <PaymentsButton />
          </span>
          <NotificationBell />
          <AccountMenu />
        </div>
      </div>
    </header>
  );
}
