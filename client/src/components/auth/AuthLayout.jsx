import Brand from "../common/Brand.jsx";
import ThemeToggle from "../common/ThemeToggle.jsx";

function AuthHeader() {
  return (
    <header className="auth-header">
      <Brand />
      <nav className="auth-navigation" aria-label="Main navigation">
        <a href="#about">About us</a>
        <a href="#contacts">Contacts</a>
        <ThemeToggle />
      </nav>
    </header>
  );
}

function WaveBackground() {
  return (
    <svg
      className="auth-waves"
      viewBox="0 0 1440 720"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {Array.from({ length: 19 }, (_, index) => {
        const start = 412 + index * 8;
        const curve = -120 + index * 7;
        const finish = 500 + index * 5;

        return (
          <path
            key={index}
            d={`M -20 ${start} C 220 ${start + 90} 350 ${start + curve} 650 ${start + curve + 5} S 1120 ${finish - 20} 1460 ${finish + 25}`}
          />
        );
      })}
    </svg>
  );
}

function AuthLayout({ children }) {
  return (
    <div className="auth-page">
      <AuthHeader />
      <WaveBackground />
      <main className="auth-main">{children}</main>
    </div>
  );
}

export default AuthLayout;
