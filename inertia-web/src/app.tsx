import { set_panic_hook } from 'inertia-core';
import { ErrorBoundary, LocationProvider, Route, Router } from 'preact-iso';
import { FlexCenter } from './components/flex-center';
import { Starfield } from './components/starfield';
import {
  StarfieldSettingsProvider,
  useStarfieldSettings,
} from './components/starfield/settings';
import { ThemedPanel } from './components/themed-panel';
import { BoardEditor } from './routes/board-editor';
import { BoardExplorer } from './routes/board-explorer';
import { Home } from './routes/home';
import { Room } from './routes/room';
import { StarfieldSettingsPage } from './routes/starfield-settings';
import { Daily } from './routes/daily';
import { DailyMockups } from './routes/daily-mockups';

set_panic_hook();

const NotFound = () => {
  return (
    <div style={{ height: '100vh', width: '100vw' }}>
      <FlexCenter expand>
        <ThemedPanel>Nothing here.</ThemedPanel>
      </FlexCenter>
    </div>
  );
};

const AppStarfield = () => {
  const { settings } = useStarfieldSettings();
  return <Starfield {...settings.value} />;
};

const App = () => (
  <main style={{ minHeight: '100svh' }}>
    <LocationProvider>
      <StarfieldSettingsProvider>
        <AppStarfield />
        <ErrorBoundary>
          <Router>
            <Route path="/" component={Home} />
            <Route path="/room/:roomId" component={Room} />
            <Route path="/explore" component={BoardExplorer} />
            <Route path="/edit" component={BoardEditor} />
            <Route path="/daily" component={Daily} />
            <Route path="/daily-mockups" component={DailyMockups} />
            <Route
              path="/starfield-settings"
              component={StarfieldSettingsPage}
            />
            <Route default component={NotFound} />
          </Router>
        </ErrorBoundary>
      </StarfieldSettingsProvider>
    </LocationProvider>
  </main>
);

export default App;
