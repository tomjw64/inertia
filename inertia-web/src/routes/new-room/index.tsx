import { randomInt } from 'es-toolkit';
import { useLocation } from 'preact-iso';
import { useEffect } from 'preact/hooks';

export const NewRoom = () => {
  const { query, route } = useLocation();

  useEffect(() => {
    const roomId = randomInt(0, 999_999);
    const search = new URLSearchParams(query).toString();
    route(search ? `/room/${roomId}?${search}` : `/room/${roomId}`, true);
  }, [query, route]);

  return null;
};
