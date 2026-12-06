import { set_panic_hook } from 'inertia-core';
import {
  ErrorBoundary,
  LocationProvider,
  Route,
  Router,
  useLocation,
} from 'preact-iso';
import { FlexCenter } from './components/flex-center';
import { Starfield } from './components/starfield';
import { ThemedPanel } from './components/themed-panel';
import { BoardEditor } from './routes/board-editor';
import { BoardExplorer } from './routes/board-explorer';
import { Home } from './routes/home';
import { Room } from './routes/room';
import {
  sandboxStarfieldSettings,
  StarfieldSandbox,
} from './routes/starfield-sandbox';
import { Daily } from './routes/daily';

set_panic_hook();

const STARFIELD_SANDBOX_PATH = '/starfield-sandbox';
const DEFAULT_STARFIELD_SETTINGS = { numStars: 500, speed: 0.5 };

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
  const { path } = useLocation();
  const settings =
    path === STARFIELD_SANDBOX_PATH
      ? sandboxStarfieldSettings.value
      : DEFAULT_STARFIELD_SETTINGS;
  return <Starfield {...settings} />;
};

const App = () => (
  <main style={{ minHeight: '100svh' }}>
    <LocationProvider>
      <AppStarfield />
      <ErrorBoundary>
        <Router>
          <Route path="/" component={Home} />
          <Route path="/room/:roomId" component={Room} />
          <Route path="/explore" component={BoardExplorer} />
          <Route path="/edit" component={BoardEditor} />
          <Route path="/daily" component={Daily} />
          <Route path={STARFIELD_SANDBOX_PATH} component={StarfieldSandbox} />
          <Route default component={NotFound} />
        </Router>
      </ErrorBoundary>
    </LocationProvider>
  </main>
);

export default App;
