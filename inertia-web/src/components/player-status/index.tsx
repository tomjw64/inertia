import { PlayerId, PlayerInfo } from 'inertia-core';
import style from './style.module.scss';
import { ComponentChild, ComponentChildren } from 'preact';
import { RenderWhen } from '../utils/RenderWhen';
import WifiIcon from '@material-symbols/svg-600/outlined/wifi.svg';
import WifiOffIcon from '@material-symbols/svg-600/outlined/wifi_off.svg';

export const PlayerList = ({ children }: { children: ComponentChildren }) => {
  return <div className={style.playerList}>{children}</div>;
};

export const PlayerListItem = ({
  userPlayerId,
  playerInfo,
  children,
  modifier,
}: {
  userPlayerId: PlayerId;
  playerInfo: PlayerInfo;
  children?: ComponentChildren;
  modifier?: ComponentChild;
}) => {
  const isPlayer = playerInfo.player_id === userPlayerId;

  const playerItemClassNames = [style.playerItem];
  if (isPlayer) {
    playerItemClassNames.push(style.isPlayer);
  }

  return (
    <div className={playerItemClassNames.join(' ')}>
      <div className={style.playerNameAndStatus}>
        <div className={style.playerMetaStatus}>
          <RenderWhen when={playerInfo.player_connected}>
            <WifiIcon className={style.connectedIcon} />
          </RenderWhen>
          <RenderWhen when={!playerInfo.player_connected}>
            <WifiOffIcon className={style.disconnectedIcon} />
          </RenderWhen>
        </div>
        <span className={style.playerName}>{playerInfo.player_name}</span>
        <div className={style.playerModifier}>{modifier}</div>
      </div>
      <div className={style.playerData}>{children}</div>
    </div>
  );
};
