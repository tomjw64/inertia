import { PlayerId, PlayerInfo } from 'inertia-core';
import { Divider } from '../divider';
import { ThemedPanel } from '../themed-panel';
import { FlexCenter } from '../flex-center';
import { PanelTitle } from '../panel-title';
import { PlayerList, PlayerListItem } from '../player-status';
import { FullWidth } from '../full-width';

export const Scoreboard = ({
  userPlayerId,
  players,
}: {
  userPlayerId: PlayerId;
  players: Record<PlayerId, PlayerInfo>;
}) => {
  return (
    <ThemedPanel>
      <FlexCenter column>
        <PanelTitle>Scoreboard</PanelTitle>
        <Divider />
        <FullWidth>
          <PlayerList>
            {Object.values(players).map((playerInfo) => {
              return (
                <PlayerListItem
                  userPlayerId={userPlayerId}
                  playerInfo={playerInfo}
                >
                  <span>{playerInfo.player_score}</span>
                </PlayerListItem>
              );
            })}
          </PlayerList>
        </FullWidth>
      </FlexCenter>
    </ThemedPanel>
  );
};
