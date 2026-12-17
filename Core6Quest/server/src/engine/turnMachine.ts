import { createActor, setup, assign } from 'xstate';
import type { InitiativeMode, TurnPhase } from '@core6/shared-types';

export interface TurnContext {
  roundNumber: number;
  initiativeMode: InitiativeMode;
  activeFaction: 'HERO' | 'ENEMY';
}

export type TurnEvent =
  | { type: 'START_COMBAT'; initiativeMode: InitiativeMode }
  | { type: 'END_HERO_TURN' }
  | { type: 'END_ENEMY_TURN' }
  | { type: 'TRIGGER_ENEMY_AMBUSH' }
  | { type: 'FINISH_COMBAT' }
  | { type: 'EXIT_TO_EXPLORATION' };

export const combatTurnMachine = setup({
  types: {
    context: {} as TurnContext,
    events: {} as TurnEvent,
  },
}).createMachine({
  id: 'core6CombatTurn',
  initial: 'EXPLORATION',
  context: {
    roundNumber: 1,
    initiativeMode: 'ALTERNATING',
    activeFaction: 'HERO',
  },
  states: {
    EXPLORATION: {
      on: {
        START_COMBAT: [
          {
            guard: ({ event }) => event.initiativeMode === 'HERO_AMBUSH',
            target: 'COMBAT_HERO_AMBUSH',
            actions: assign({
              roundNumber: () => 1,
              initiativeMode: ({ event }) => event.initiativeMode,
              activeFaction: () => 'HERO',
            }),
          },
          {
            guard: ({ event }) => event.initiativeMode === 'ENEMY_AMBUSH',
            target: 'COMBAT_ENEMY_AMBUSH',
            actions: assign({
              roundNumber: () => 1,
              initiativeMode: ({ event }) => event.initiativeMode,
              activeFaction: () => 'ENEMY',
            }),
          },
          {
            target: 'COMBAT_HERO_TURN',
            actions: assign({
              roundNumber: () => 1,
              initiativeMode: ({ event }) => event.initiativeMode,
              activeFaction: () => 'HERO',
            }),
          },
        ],
      },
    },
    COMBAT_HERO_AMBUSH: {
      on: {
        END_HERO_TURN: {
          target: 'COMBAT_ENEMY_TURN',
          actions: assign({
            activeFaction: () => 'ENEMY',
          }),
        },
        TRIGGER_ENEMY_AMBUSH: {
          target: 'COMBAT_ENEMY_AMBUSH',
          actions: assign({
            initiativeMode: () => 'ENEMY_AMBUSH',
            activeFaction: () => 'ENEMY',
          }),
        },
        FINISH_COMBAT: 'COMBAT_AFTERMATH',
      },
    },
    COMBAT_ENEMY_AMBUSH: {
      on: {
        END_ENEMY_TURN: {
          target: 'COMBAT_HERO_TURN',
          actions: assign({
            roundNumber: ({ context }) => context.roundNumber + 1,
            activeFaction: () => 'HERO',
          }),
        },
        FINISH_COMBAT: 'COMBAT_AFTERMATH',
      },
    },
    COMBAT_HERO_TURN: {
      on: {
        END_HERO_TURN: {
          target: 'COMBAT_ENEMY_TURN',
          actions: assign({
            activeFaction: () => 'ENEMY',
          }),
        },
        TRIGGER_ENEMY_AMBUSH: {
          target: 'COMBAT_ENEMY_AMBUSH',
          actions: assign({
            initiativeMode: () => 'ENEMY_AMBUSH',
            activeFaction: () => 'ENEMY',
          }),
        },
        FINISH_COMBAT: 'COMBAT_AFTERMATH',
      },
    },
    COMBAT_ENEMY_TURN: {
      on: {
        END_ENEMY_TURN: {
          target: 'COMBAT_HERO_TURN',
          actions: assign({
            roundNumber: ({ context }) => context.roundNumber + 1,
            activeFaction: () => 'HERO',
          }),
        },
        FINISH_COMBAT: 'COMBAT_AFTERMATH',
      },
    },
    COMBAT_AFTERMATH: {
      on: {
        EXIT_TO_EXPLORATION: 'EXPLORATION',
      },
    },
  },
});

export function advanceTurnPhase(
  currentPhase: TurnPhase,
  roundNumber: number,
  initiativeMode: InitiativeMode,
  event: TurnEvent
): { turnPhase: TurnPhase; roundNumber: number; initiativeMode: InitiativeMode; activeFaction: 'HERO' | 'ENEMY' } {
  const actor = createActor(combatTurnMachine, {
    snapshot: combatTurnMachine.resolveState({
      value: currentPhase,
      context: {
        roundNumber,
        initiativeMode,
        activeFaction:
          currentPhase === 'COMBAT_ENEMY_TURN' || currentPhase === 'COMBAT_ENEMY_AMBUSH'
            ? 'ENEMY'
            : 'HERO',
      },
    }),
  });
  actor.start();
  actor.send(event);
  const snap = actor.getSnapshot();
  actor.stop();
  return {
    turnPhase: snap.value as TurnPhase,
    roundNumber: snap.context.roundNumber,
    initiativeMode: snap.context.initiativeMode,
    activeFaction: snap.context.activeFaction,
  };
}
