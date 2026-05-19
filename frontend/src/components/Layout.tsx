import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { Button } from "./ui";

function navClass({ isActive }: { isActive: boolean }) {
  return `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
    isActive
      ? "bg-sky-100 text-brand-dark"
      : "text-slate-600 hover:bg-slate-100"
  }`;
}

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to="/" className="text-lg font-bold text-brand-dark">
            Course<span className="text-slate-900">Platform</span>
          </Link>

          <nav className="flex items-center gap-1">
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
            {user ? (
              <>
                <span className="hidden text-sm text-slate-500 sm:inline">
                  {user.full_name || user.email}{" "}
                  <span className="text-xs">({user.role})</span>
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
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-400">
        CoursePlatform — a portfolio demo · Django REST + React
      </footer>
    </div>
  );
}
