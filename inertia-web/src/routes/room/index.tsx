import {
  apply_solution,
  FromClientMessage,
  RoomState,
  SolutionStep,
  ToClientMessage,
} from 'inertia-core';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { ErrorPage } from '../../components/error-page';
import { AppControls } from '../../components/room-controls';
import { RoundBidding } from '../../components/round-bidding';
import { RoundSolving } from '../../components/round-solving';
import { RoundSummary } from '../../components/round-summary';
import { ACTOR_FLIP_ANIMATE_DURATION } from '../../components/simple-board';
import { useUrlDifficultyBounds } from '../../utils/difficulty';
import { defaultPosition } from '../../utils/board';
import { RoomWebSocket } from '../../utils/room-websocket';
import {
  getPlayerId,
  getPlayerName,
  getPlayerReconnectKey,
} from '../../utils/storage';
import { usePlayhead } from '../../utils/hooks/use-playhead';
import { useWakeLock } from '../../utils/hooks/use-wake-lock';

const RoomStateType = {
  None: 'None',
  Closed: 'Closed',
  RoundSummary: 'RoundSummary',
  RoundStart: 'RoundStart',
  RoundBidding: 'RoundBidding',
  RoundSolving: 'RoundSolving',
} as const satisfies { [K in RoomState['type']]: K };

const ToClientMessageType = {
  RoomUpdate: 'RoomUpdate',
  CountdownUpdate: 'CountdownUpdate',
  ExplicitPong: 'ExplicitPong',
} as const satisfies { [K in ToClientMessage['type']]: K };

const getServerSolution = (roomState: RoomState): SolutionStep[] => {
  if (roomState.type === RoomStateType.RoundSolving) {
    return roomState.content.solution;
  }
  if (roomState.type === RoomStateType.RoundSummary) {
    return roomState.content.last_round_solution ?? [];
  }
  return [];
};

export const Room = ({ roomId: roomIdString }: { roomId: string }) => {
  const websocket = useRef<RoomWebSocket | null>(null);
  const roomId = parseInt(roomIdString);

  const [userPlayerId] = useState(getPlayerId);
  const [userPlayerReconnectKey] = useState(getPlayerReconnectKey);
  const [userPlayerName] = useState(getPlayerName);
  const difficultyBounds = useUrlDifficultyBounds();

  const [roomState, setRoomState] = useState<RoomState>({
    type: RoomStateType.None,
  });
  useWakeLock(
    roomState.type === RoomStateType.RoundStart ||
      roomState.type === RoomStateType.RoundBidding ||
      roomState.type === RoomStateType.RoundSolving,
  );

  const [countdownTimeLeft, setCountdownTimeLeft] = useState(0);

  const initialPosition = useMemo(() => {
    if (
      roomState.type === RoomStateType.None ||
      roomState.type === RoomStateType.Closed
    ) {
      return defaultPosition();
    } else if (roomState.type === RoomStateType.RoundSummary) {
      return roomState.content.last_round_board ?? defaultPosition();
    } else {
      return roomState.content.board;
    }
    // Fine because we know the board only ever changes when the state type
    // changes and we don't want to put the board data here because useMemo uses
    // shallow equality.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomState.type]);

  const { position: appliedStepCount, playTo: playToStepCount } = usePlayhead(
    0,
    (ACTOR_FLIP_ANIMATE_DURATION + 0.1) * 1000,
  );
  const appliedServerSolution = useMemo(
    () => getServerSolution(roomState).slice(0, appliedStepCount),
    [roomState, appliedStepCount],
  );
  const [localSolution, setLocalSolution] = useState<SolutionStep[]>([]);

  const solver =
    roomState.type === RoomStateType.RoundSolving
      ? roomState.content.solver
      : undefined;
  const solutionToApply =
    solver === userPlayerId ? localSolution : appliedServerSolution;

  useEffect(() => {
    setLocalSolution([]);
  }, [roomState.type, solver]);

  const actorSquares = useMemo(() => {
    return apply_solution(initialPosition, solutionToApply);
  }, [solutionToApply, initialPosition]);

  const position = useMemo(
    () => ({
      walled_board: initialPosition.walled_board,
      goal: initialPosition.goal,
      actor_squares: actorSquares,
    }),
    [actorSquares, initialPosition.goal, initialPosition.walled_board],
  );

  useEffect(() => {
    websocket.current = new RoomWebSocket();
    const ws = websocket.current;
    ws.onOpen(() => {
      ws.send({
        type: 'Join',
        content: {
          player_name: userPlayerName,
          player_id: userPlayerId,
          player_reconnect_key: userPlayerReconnectKey,
          room_id: roomId,
          ...difficultyBounds,
        },
      });
    });
    ws.onMessage((msg: ToClientMessage) => {
      if (msg.type === ToClientMessageType.RoomUpdate) {
        setRoomState(msg.content);
        playToStepCount(getServerSolution(msg.content).length);
      } else if (msg.type === ToClientMessageType.CountdownUpdate) {
        setCountdownTimeLeft(msg.content.server_time_left_millis);
      }
    });
    return () => {
      ws.close();
    };
  }, [
    userPlayerId,
    userPlayerName,
    userPlayerReconnectKey,
    roomId,
    difficultyBounds,
    playToStepCount,
  ]);

  const send = (msg: FromClientMessage) => websocket.current?.send(msg);

  const onMoveActor = (step: SolutionStep) => {
    const updated = [...localSolution, step];
    send({ type: 'UpdateSolution', content: { solution: updated } });
    setLocalSolution(updated);
  };

  const getRoundStateComponent = () => {
    if (roomState.type === RoomStateType.RoundSummary) {
      return (
        <RoundSummary
          state={roomState.content}
          userPlayerId={userPlayerId}
          position={position}
          onStartRound={() => send({ type: 'StartRound' })}
        />
      );
    }

    if (
      roomState.type === RoomStateType.RoundStart ||
      roomState.type === RoomStateType.RoundBidding
    ) {
      return (
        <RoundBidding
          state={roomState.content}
          userPlayerId={userPlayerId}
          position={position}
          onBid={(bid) => send({ type: 'Bid', content: { bid_value: bid } })}
          onReadyBid={() => send({ type: 'ReadyBid' })}
          onUnreadyBid={() => send({ type: 'UnreadyBid' })}
          countdownTimeLeft={countdownTimeLeft}
        />
      );
    }

    if (roomState.type === RoomStateType.RoundSolving) {
      return (
        <RoundSolving
          state={roomState.content}
          userPlayerId={userPlayerId}
          position={position}
          countdownTimeLeft={countdownTimeLeft}
          onYieldSolve={() => send({ type: 'YieldSolve' })}
          onMoveActor={onMoveActor}
        />
      );
    }

    if (roomState.type === RoomStateType.None) {
      return <ErrorPage>Nothing here.</ErrorPage>;
    }

    if (roomState.type === RoomStateType.Closed) {
      return <ErrorPage>Room closed.</ErrorPage>;
    }

    return <ErrorPage>Unknown state.</ErrorPage>;
  };

  return (
    <>
      <AppControls />
      {getRoundStateComponent()}
    </>
  );
};
