import { useEffect, useMemo, useState } from "react";
import { getHubApp, hubApps } from "../catalog";
import "./styles.css";

export function HubApp() {
  const [hash, setHash] = useState(() => window.location.hash || "#/");

  useEffect(() => {
    const onHashChange = () => setHash(window.location.hash || "#/");
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const activeId = hash.replace(/^#\/?/, "");
  const activeApp = getHubApp(activeId);
  const grouped = useMemo(
    () =>
      hubApps.reduce<Record<string, typeof hubApps>>((groups, app) => {
        groups[app.category] = groups[app.category] ?? [];
        groups[app.category].push(app);
        return groups;
      }, {}),
    [],
  );

  return (
    <div className="hub-shell">
      <aside className="hub-sidebar">
        <a className="hub-logo" href="#/">
          Chidori Mock
        </a>
        <nav>
          <a className={!activeApp ? "active" : ""} href="#/">
            Home
          </a>
          {hubApps.map((app) => (
            <a className={activeApp?.id === app.id ? "active" : ""} href={app.route} key={app.id}>
              {app.name}
            </a>
          ))}
        </nav>
      </aside>

      <main className="hub-main">
        {activeApp ? (
          <section className="hub-app-view">
            <header className="hub-app-header">
              <div>
                <p>{activeApp.packageName}</p>
                <h1>{activeApp.name}</h1>
              </div>
              <div className="hub-header-actions">
                <code>{activeApp.devCommand}</code>
                <a href={activeApp.standaloneUrl}>Standalone</a>
                <a href="#/">Home</a>
              </div>
            </header>
            <div className="hub-embedded-app">
              <activeApp.App />
            </div>
          </section>
        ) : (
          <section className="hub-home">
            <header className="hub-home-header">
              <div>
                <p>Virtual apps</p>
                <h1>Chidori Mock Hub</h1>
              </div>
              <span>{hubApps.length} packages</span>
            </header>

            {Object.entries(grouped).map(([category, apps]) => (
              <section className="hub-category" key={category}>
                <h2>{category}</h2>
                <div className="hub-card-grid">
                  {apps.map((app) => (
                    <a className="hub-card" href={app.route} key={app.id}>
                      <div>
                        <span>{app.packageName}</span>
                        <h3>{app.name}</h3>
                        <p>{app.description}</p>
                      </div>
                      <ul>
                        {app.capabilities.map((capability) => (
                          <li key={capability}>{capability}</li>
                        ))}
                      </ul>
                    </a>
                  ))}
                </div>
              </section>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
