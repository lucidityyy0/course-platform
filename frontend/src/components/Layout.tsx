import { AnimatePresence, motion } from "framer-motion";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { Button, ThemeToggle } from "./ui";

function navClass({ isActive }: { isActive: boolean }) {
  return `rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
    isActive
      ? "bg-brand-soft text-brand-soft-fg"
      : "text-muted hover:bg-surface-2 hover:text-fg"
  }`;
}

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div className="flex min-h-screen flex-col bg-bg text-fg">
      <header className="sticky top-0 z-20 border-b border-border bg-surface/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link
            to="/"
            className="flex items-center gap-2 text-lg font-semibold tracking-tight"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-sm font-bold text-brand-fg">
              C
            </span>
            <span>
              <span className="text-brand">Course</span>
              <span className="text-fg">Platform</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 sm:flex">
            <NavLink to="/" end className={navClass}>
              Catalog
            </NavLink>
            {user?.role === "student" && (
              <>
                <NavLink to="/my-learning" className={navClass}>
                  My Learning
                </NavLink>
                <NavLink to="/certificates" className={navClass}>
                  Certificates
                </NavLink>
              </>
            )}
            {user?.role === "instructor" && (
              <NavLink to="/instructor" className={navClass}>
                Dashboard
              </NavLink>
            )}
          </nav>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            {user ? (
              <>
                <span className="hidden text-sm text-muted sm:inline">
                  {user.full_name || user.email}{" "}
                  <span className="text-xs text-faint">({user.role})</span>
                </span>
                <Button
                  variant="outline"
                  onClick={() => {
                    logout();
                    navigate("/login");
                  }}
                >
                  Log out
                </Button>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost">Log in</Button>
                </Link>
                <Link to="/register">
                  <Button>Sign up</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="border-t border-border py-6 text-center text-xs text-faint">
        CoursePlatform, a portfolio demo built with Django REST and React.
      </footer>
    </div>
  );
}
