import PlayerPage from './player/PlayerPage';
import HostPage from './host/HostPage';
import { InvalidLink } from './lib/ui';

export default function App() {
  // /p/<token>/<id>: de id is alleen voor de lezer, dus /p/<token> werkt ook
  const [, kind, token] = window.location.pathname.split('/');
  if (kind === 'p' && token) return <PlayerPage token={token} />;
  if (kind === 'host' && token) return <HostPage token={token} />;
  return <InvalidLink />;
}
